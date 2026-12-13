// /api/enquiry — Vercel serverless function for the SGT contact form.
//
// GET  → public settings for the contact page (the Cloudflare Turnstile site key).
// POST → handles an enquiry:
//   1. Checks the request came from this website, validates the fields and
//      verifies the Cloudflare Turnstile "are you a person?" check.
//   2. Applies limits: 5 enquiries per hour per connection, and site-wide caps
//      so a flood can't turn the mailbox into a spam cannon.
//   3. Saves the enquiry to Supabase (table: public.enquiries).
//   4. Emails an alert to SGT and an automatic confirmation to the visitor,
//      through Microsoft 365 SMTP (smtp.office365.com, port 587, STARTTLS).
//
// Settings come from environment variables (see .env.example and SETUP.md).
// The email wording is in notificationEmail(), confirmationEmail() and floodWarningEmail().

import { createHmac, randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';

// Must match the <option> values on the contact form.
const SERVICES = {
  lca: 'Life Cycle Assessment & Carbon Footprint Reduction',
  recycling: 'Recycling Technologies & Recycled Products',
  robotics: 'Robotics & Automation Development',
  modelling: 'Modelling, Simulation & Digital Twin Development',
  quality: 'Quality Assurance & Productivity Consultancy',
  software: 'Custom Operational Management Software',
  'fire-safety': 'Collaborative Fire Safety Systems',
  materials: 'Advanced Materials & Composites',
  manufacturing: 'Manufacturing & Process Development',
  energy: 'Energy & Sustainability',
  research: 'Collaborative Research & Development',
  projects: 'Technical Project Support',
  other: 'Other enquiry',
};

const MAX_BODY_BYTES = 32 * 1024;
const SITE_URL = 'https://www.sglobetech.co.uk';
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function readConfig() {
  const env = (name, fallback = '') => (process.env[name] ?? fallback).trim();
  const int = (name, fallback) => {
    const n = Number.parseInt(env(name), 10);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  const smtpUser = env('SMTP_USER');
  const supabaseKey = env('SUPABASE_SECRET_KEY');
  return {
    supabaseUrl: env('SUPABASE_URL').replace(/\/+$/, ''),
    supabaseKey,
    smtpHost: env('SMTP_HOST', 'smtp.office365.com'),
    smtpPort: int('SMTP_PORT', 587),
    smtpUser,
    smtpPass: process.env.SMTP_PASS ?? '',
    smtpRequireTls: env('SMTP_REQUIRE_TLS', 'true') !== 'false',
    mailFrom: env('MAIL_FROM', smtpUser),
    mailFromName: env('MAIL_FROM_NAME', 'Sustainability Globe Technologies'),
    enquiryTo: env('ENQUIRY_TO', 'udy@sglobetech.co.uk'),
    allowedOrigins: env('ALLOWED_ORIGINS').split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean),
    turnstileSiteKey: env('TURNSTILE_SITE_KEY'),
    turnstileSecret: env('TURNSTILE_SECRET_KEY'),
    // Secret key for the IP-address codes. Falls back to the Supabase secret key, so the
    // codes can't be reversed by anyone who only has this source code.
    ipHashKey: env('IP_HASH_SALT') || supabaseKey,
    perIpLimit: int('MAX_PER_CONNECTION_PER_HOUR', 5),
    emailLimit: int('MAX_EMAILED_PER_HOUR', 20),
    storeLimit: int('MAX_STORED_PER_HOUR', 100),
  };
}

export default async function handler(req, res) {
  const cfg = readConfig();

  if (req.method === 'GET') {
    return send(res, 200, { turnstileSiteKey: cfg.turnstileSiteKey || null }, 'public, max-age=300');
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return send(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  if (!originAllowed(req, cfg)) {
    return send(res, 403, { ok: false, error: 'This form can only be sent from the SGT website.' });
  }

  let body;
  try {
    body = await readJson(req);
  } catch {
    return send(res, 400, { ok: false, error: 'The form could not be read. Please try again.' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return send(res, 400, { ok: false, error: 'The form could not be read. Please try again.' });
  }

  // Hidden "website" field: people never see it, simple spam bots fill it in.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return send(res, 200, { ok: true, reference: 'SGT-' + randomUUID().slice(0, 8).toUpperCase(), confirmationSent: true });
  }

  const check = validate(body);
  if (!check.ok) return send(res, 400, { ok: false, error: check.error, field: check.field });
  const enquiry = check.value;
  const ip = clientIp(req);

  // Cloudflare Turnstile: proves a real browser/person filled in the form.
  if (cfg.turnstileSecret) {
    const human = await verifyTurnstile(cfg, body.turnstileToken, ip);
    if (!human) {
      return send(res, 403, { ok: false, error: 'We could not confirm that this enquiry was sent by a person. Please reload the page and try again.' });
    }
  } else {
    console.warn('[enquiry] TURNSTILE_SECRET_KEY not set: the human check is OFF.');
  }

  const dbReady = Boolean(cfg.supabaseUrl && cfg.supabaseKey);
  const mailReady = Boolean(cfg.smtpUser && cfg.smtpPass && cfg.mailFrom);
  if (!dbReady) console.error('[enquiry] SUPABASE_URL / SUPABASE_SECRET_KEY not set: enquiry will not be stored.');
  if (!mailReady) console.error('[enquiry] SMTP_USER / SMTP_PASS not set: emails will not be sent.');
  if (!dbReady && !mailReady) {
    return send(res, 500, { ok: false, error: 'The enquiry service is not set up yet.' });
  }

  const ipHash = createHmac('sha256', cfg.ipHashKey || 'unconfigured').update(ip).digest('hex');

  // Limits, based on enquiries saved in the last hour:
  //   * per connection: perIpLimit           → refuse (429)
  //   * site-wide:      storeLimit           → refuse (503)
  //   * site-wide:      emailLimit           → still save, but send no emails
  //                                            (and warn SGT once, when first reached)
  let sendEmails = true;
  let sendFloodWarning = false;
  if (dbReady) {
    try {
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const recent = await (await supabase(cfg,
        `enquiries?select=ip_hash&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=${cfg.storeLimit}`)).json();
      if (recent.length >= cfg.storeLimit) {
        console.error(`[enquiry] Site-wide limit reached: ${recent.length}+ enquiries in the last hour. Refusing new ones.`);
        return send(res, 503, { ok: false, error: 'We are receiving an unusually high number of enquiries. Please try again later.' });
      }
      if (recent.filter((row) => row.ip_hash === ipHash).length >= cfg.perIpLimit) {
        return send(res, 429, { ok: false, error: 'We have received several enquiries from your connection in the last hour. Please try again later.' });
      }
      if (recent.length >= cfg.emailLimit) {
        sendEmails = false;
        sendFloodWarning = recent.length === cfg.emailLimit;
      }
    } catch (error) {
      console.error('[enquiry] Limit check failed:', error.message);
    }
  }

  // 1) Save to Supabase.
  let id = null;
  if (dbReady) {
    try {
      const saved = await supabase(cfg, 'enquiries?select=id', {
        method: 'POST',
        prefer: 'return=representation',
        body: { ...enquiry, ip_hash: ipHash },
      });
      id = (await saved.json())[0]?.id ?? null;
    } catch (error) {
      console.error('[enquiry] Could not save to Supabase:', error.message);
    }
  }
  const reference = 'SGT-' + (id ?? randomUUID()).slice(0, 8).toUpperCase();

  // 2) Send the emails (alert to SGT first, then the visitor's confirmation).
  let notifiedAt = null;
  let confirmationSentAt = null;
  const errors = [];
  if (mailReady && (sendEmails || sendFloodWarning)) {
    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpPort === 465,
      requireTLS: cfg.smtpRequireTls && cfg.smtpPort !== 465,
      auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      tls: { minVersion: 'TLSv1.2' },
    });
    const from = { name: cfg.mailFromName, address: cfg.mailFrom };

    if (sendEmails) {
      try {
        await transporter.sendMail({ from, to: cfg.enquiryTo, replyTo: { name: enquiry.name, address: enquiry.email }, ...notificationEmail(enquiry, reference, Boolean(id)) });
        notifiedAt = new Date().toISOString();
      } catch (error) {
        errors.push('notification: ' + error.message);
        console.error('[enquiry] Notification email failed:', error.message);
      }
      try {
        await transporter.sendMail({
          from,
          to: { name: enquiry.name, address: enquiry.email },
          replyTo: cfg.enquiryTo,
          headers: { 'Auto-Submitted': 'auto-generated', 'X-Auto-Response-Suppress': 'All' },
          ...confirmationEmail(enquiry, reference, cfg.enquiryTo),
        });
        confirmationSentAt = new Date().toISOString();
      } catch (error) {
        errors.push('confirmation: ' + error.message);
        console.error('[enquiry] Confirmation email failed:', error.message);
      }
    } else {
      try {
        await transporter.sendMail({ from, to: cfg.enquiryTo, ...floodWarningEmail(cfg) });
      } catch (error) {
        console.error('[enquiry] Flood warning email failed:', error.message);
      }
    }
    transporter.close();
  }
  if (!sendEmails) {
    errors.push(`emails skipped: more than ${cfg.emailLimit} enquiries site-wide in the last hour`);
    console.warn(`[enquiry] ${reference}: emails skipped (site-wide hourly email limit reached).`);
  }

  // 3) Record what happened with the emails.
  if (id) {
    try {
      await supabase(cfg, `enquiries?id=eq.${id}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          notified_at: notifiedAt,
          confirmation_sent_at: confirmationSentAt,
          email_error: errors.length ? errors.join(' | ').slice(0, 1000) : (mailReady ? null : 'SMTP not configured'),
        },
      });
    } catch (error) {
      console.error('[enquiry] Could not record email status:', error.message);
    }
  }

  if (!id && !notifiedAt) {
    return send(res, 502, { ok: false, error: 'Your enquiry could not be sent just now.' });
  }
  console.log(`[enquiry] ${reference} received (stored: ${Boolean(id)}, alert: ${Boolean(notifiedAt)}, confirmation: ${Boolean(confirmationSentAt)})`);
  return send(res, 200, { ok: true, reference, confirmationSent: Boolean(confirmationSentAt) });
}

// ---------------------------------------------------------------- emails

function notificationEmail(e, reference, stored) {
  const rows = [
    ['Reference', reference],
    ['Name', e.name],
    ['Email', e.email],
    ['Organisation', e.organisation || 'Not specified'],
    ['Area of interest', e.service_label || 'Not specified'],
    ['Target timescale', e.timescale || 'Not specified'],
  ];
  const footer = stored
    ? 'Saved in Supabase (table: enquiries). Reply to this email to answer the enquirer directly. The details above were typed by a website visitor: treat any links in them with care.'
    : 'WARNING: this enquiry could NOT be saved to Supabase. This email is the only copy.';
  const text = [
    'New enquiry from the SGT website', '',
    ...rows.map(([k, v]) => `${k}: ${v}`), '',
    'PROJECT SUMMARY', e.message, '',
    footer,
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0d2838;line-height:1.5">
<h2 style="margin:0 0 12px">New enquiry from the SGT website</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#596e76;vertical-align:top">${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`).join('')}</table>
<h3 style="margin:20px 0 6px">Project summary</h3>
<p style="white-space:pre-wrap;margin:0">${esc(e.message)}</p>
<p style="margin-top:24px;color:${stored ? '#596e76' : '#b42318'};font-size:13px">${esc(footer)}</p></div>`;
  return {
    subject: oneLine(`New website enquiry: ${e.name}${e.service_label ? ' – ' + e.service_label : ''} [${reference}]`),
    text,
    html,
  };
}

// Visitor-supplied text is deliberately NOT repeated in this email, apart from a first
// name that has passed strict checks, so the form can't be used to send other people spam.
function confirmationEmail(e, reference, contactAddress) {
  const firstWord = e.name.split(/\s+/)[0];
  // Only letters, apostrophes and hyphens (no dots), so nothing can turn into a link.
  const greeting = /^[\p{L}\p{M}'’-]{1,40}$/u.test(firstWord) ? `Hello ${firstWord},` : 'Hello,';
  const area = e.service && e.service !== 'other' ? ` about ${e.service_label}` : '';
  const text = [
    greeting, '',
    `Thank you for contacting Sustainability Globe Technologies. We have received your enquiry${area} and will review it and get back to you by email.`, '',
    `Your reference: ${reference}`, '',
    `If you would like to add anything, simply reply to this email or write to ${contactAddress}, quoting your reference.`, '',
    'Kind regards,',
    'Sustainability Globe Technologies Ltd',
    'Glasgow, Scotland · Registered in Scotland SC908278',
    SITE_URL, '',
    '—',
    'This is an automatic confirmation, sent once because this address was entered in the contact form on our website. If that was not you, please ignore this email.',
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0d2838;line-height:1.6;max-width:560px">
<p>${esc(greeting)}</p>
<p>Thank you for contacting Sustainability Globe Technologies. We have received your enquiry${esc(area)} and will review it and get back to you by email.</p>
<p style="background:#eef5f4;border-left:3px solid #0a8a74;padding:10px 14px">Your reference: <strong>${esc(reference)}</strong></p>
<p>If you would like to add anything, simply reply to this email or write to <a href="mailto:${esc(contactAddress)}">${esc(contactAddress)}</a>, quoting your reference.</p>
<p>Kind regards,<br><strong>Sustainability Globe Technologies Ltd</strong><br>Glasgow, Scotland · Registered in Scotland SC908278<br><a href="${SITE_URL}">${SITE_URL.replace('https://', '')}</a></p>
<p style="color:#596e76;font-size:12px;border-top:1px solid #d7e1e3;padding-top:12px;margin-top:24px">This is an automatic confirmation, sent once because this address was entered in the contact form on our website. If that was not you, please ignore this email.</p></div>`;
  return { subject: `We have received your enquiry (${reference}) – Sustainability Globe Technologies`, text, html };
}

function floodWarningEmail(cfg) {
  const text = [
    `The SGT website has received ${cfg.emailLimit} enquiries in the last hour, which is unusual and may be spam.`, '',
    'To protect your mailbox, further enquiries this hour are being SAVED in Supabase without sending any emails',
    '(no alerts to you and no confirmations to visitors). Normal emails resume automatically once the rate drops.',
    `If more than ${cfg.storeLimit} arrive within an hour, new enquiries are refused until the rate drops.`, '',
    'What to do:',
    '1. Open Supabase → Table Editor → enquiries and look at the newest rows. Set the status of junk rows to "spam".',
    '2. If it continues, turn on Vercel → Project → Firewall → Attack Challenge Mode.',
    '3. Check that TURNSTILE_SECRET_KEY is set in Vercel (the human check).',
  ].join('\n');
  return { subject: 'SGT website: unusually many enquiries in the last hour', text };
}

// ---------------------------------------------------------------- validation

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
// Letters in any language, plus spaces, apostrophes, hyphens, full stops and commas.
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}'’ .,-]*$/u;

function field(value, { max, multiline = false }) {
  if (value == null) return '';
  if (typeof value !== 'string') return null;
  let v = value.replace(/\r\n?/g, '\n').replace(CONTROL_CHARS, '');
  if (!multiline) v = v.replace(/\s+/g, ' ');
  v = v.trim();
  return v.length > max ? null : v;
}

function validate(body) {
  const name = field(body.name, { max: 120 });
  const email = field(body.email, { max: 200 });
  const organisation = field(body.organisation, { max: 200 });
  const service = field(body.service, { max: 40 });
  const message = field(body.message, { max: 6000, multiline: true });
  const timescale = field(body.timescale, { max: 160 });

  if (!name) return { ok: false, field: 'name', error: 'Please enter your name.' };
  if (!NAME_RE.test(name) || /\.\p{L}/u.test(name)) {
    return { ok: false, field: 'name', error: 'Please enter your name using letters only (for initials, add a space after the full stop, e.g. "J. Smith").' };
  }
  if (!email || !EMAIL_RE.test(email)) return { ok: false, field: 'email', error: 'Please enter a valid email address.' };
  if (organisation === null) return { ok: false, field: 'organisation', error: 'Organisation is too long.' };
  if (service === null || (service && !Object.hasOwn(SERVICES, service))) return { ok: false, field: 'service', error: 'Please choose an area of interest from the list.' };
  if (!message || message.length < 20) return { ok: false, field: 'message', error: 'Please write a project summary of at least 20 characters.' };
  if (timescale === null) return { ok: false, field: 'timescale', error: 'Target timescale is too long.' };

  return {
    ok: true,
    value: {
      name,
      email,
      organisation: organisation || null,
      service: service || null,
      service_label: service ? SERVICES[service] : null,
      message,
      timescale: timescale || null,
    },
  };
}

// ---------------------------------------------------------------- helpers

async function verifyTurnstile(cfg, token, ip) {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: cfg.turnstileSecret, response: token, remoteip: ip, idempotency_key: randomUUID() }),
      signal: AbortSignal.timeout(8000),
    });
    const result = await response.json();
    if (!result.success) console.warn('[enquiry] Turnstile check failed:', (result['error-codes'] || []).join(', ') || 'unknown');
    return result.success === true;
  } catch (error) {
    console.error('[enquiry] Turnstile check could not be completed:', error.message);
    return false;
  }
}

async function supabase(cfg, path, { method = 'GET', body, prefer } = {}) {
  const headers = { apikey: cfg.supabaseKey, Accept: 'application/json' };
  // Legacy service_role keys are JWTs ("eyJ…") and also go in Authorization.
  if (cfg.supabaseKey.startsWith('eyJ')) headers.Authorization = `Bearer ${cfg.supabaseKey}`;
  if (body) headers['Content-Type'] = 'application/json';
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(`${cfg.supabaseUrl}/rest/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`${method} ${path.split('?')[0]} → HTTP ${response.status} ${detail}`);
  }
  return response;
}

// Stops other websites submitting the form from a visitor's browser. (Scripts can fake
// this header, which is why the Turnstile check and the limits exist as well.)
function originAllowed(req, cfg) {
  const origin = header(req, 'origin');
  if (!origin) return false;
  let host;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  if (cfg.allowedOrigins.includes(origin.replace(/\/+$/, ''))) return true;
  const ownHost = header(req, 'x-forwarded-host') || header(req, 'host');
  return Boolean(ownHost) && host === ownHost;
}

// On Vercel these headers are set by Vercel's own network from the real connection.
// (On the local test server they can be set by hand, which the tests use.)
function clientIp(req) {
  return (
    header(req, 'x-real-ip') ||
    (header(req, 'x-forwarded-for') || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

function header(req, name) {
  const v = req.headers?.[name];
  return Array.isArray(v) ? v[0] : v || '';
}

async function readJson(req) {
  // On Vercel, req.body is already parsed for JSON requests.
  if (req.body !== undefined && req.body !== null && req.body !== '') {
    return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error('Body too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function send(res, status, payload, cacheControl = 'no-store') {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.end(JSON.stringify(payload));
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function oneLine(value) {
  return String(value).replace(/[\r\n]+/g, ' ').slice(0, 200);
}
