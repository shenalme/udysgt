// Local test server for the SGT website.
//
//   npm run dev        → site + /api/enquiry with a FAKE database and FAKE mail server.
//                        (The Cloudflare human check is off unless TURNSTILE_SITE_KEY and
//                        TURNSTILE_SECRET_KEY are set; Cloudflare's test keys work on localhost.)
//                        Nothing leaves your computer. "Sent" emails are saved in
//                        dev/outbox/*.eml (open them in Mail) and stored enquiries
//                        in dev/outbox/enquiries.json.
//
//   npm run dev:real   → same site, but uses the real Supabase project and Microsoft 365
//                        mailbox from your .env file. Use this to check your settings
//                        before deploying to Vercel. Real emails WILL be sent.
//
// Then open http://localhost:3000/contact.html

import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const OUTBOX = join(ROOT, 'dev', 'outbox');
const PORT = Number(process.env.PORT || 3000);
const SMTP_PORT = 2525;
const REAL = process.argv.includes('--real');
const MOCK_KEY = 'local-dev-secret';

if (!REAL) {
  const defaults = {
    SUPABASE_URL: `http://localhost:${PORT}/__mock-supabase`,
    SUPABASE_SECRET_KEY: MOCK_KEY,
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(SMTP_PORT),
    SMTP_REQUIRE_TLS: 'false',
    SMTP_USER: 'udy@sglobetech.co.uk',
    SMTP_PASS: 'local-dev',
    MAIL_FROM: 'udy@sglobetech.co.uk',
    ENQUIRY_TO: 'udy@sglobetech.co.uk',
  };
  for (const [key, value] of Object.entries(defaults)) process.env[key] ??= value;
  await mkdir(OUTBOX, { recursive: true });
  await startFakeSmtp();
}

const { default: enquiryHandler } = await import('../api/enquiry.js');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === '/api/enquiry') return await enquiryHandler(req, res);
    if (!REAL && url.pathname.startsWith('/__mock-supabase/rest/v1/enquiries')) return await mockSupabase(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply(res, 405, 'Method not allowed');
    const relative = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = normalize(join(PUBLIC, relative));
    if (!file.startsWith(PUBLIC + sep)) return reply(res, 403, 'Forbidden');
    const data = await readFile(file).catch(() => null);
    if (!data) return reply(res, 404, 'Not found');
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) reply(res, 500, 'Server error');
  }
}).listen(PORT, () => {
  console.log(`\nSGT website running at http://localhost:${PORT}/contact.html`);
  console.log(REAL
    ? '  Mode: REAL — using Supabase and Microsoft 365 settings from .env. Real emails will be sent.\n'
    : `  Mode: local test — fake database and fake mail server. Emails are saved in dev/outbox/\n`);
});

function reply(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

// ---------------------------------------------------------------- fake mail server

async function startFakeSmtp() {
  const { SMTPServer } = await import('smtp-server');
  const server = new SMTPServer({
    disabledCommands: ['STARTTLS'],
    allowInsecureAuth: true,
    authOptional: true,
    logger: false,
    onAuth(auth, session, callback) {
      callback(null, { user: auth.username });
    },
    onData(stream, session, callback) {
      const chunks = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', async () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        const to = session.envelope.rcptTo.map((r) => r.address).join(', ');
        const file = join(OUTBOX, `${new Date().toISOString().replace(/[:.]/g, '-')}_${to.replace(/[^a-z0-9@.-]+/gi, '_')}.eml`);
        await writeFile(file, raw);
        console.log(`  [fake mail] to ${to} (login: ${session.user || 'none'}) → dev/outbox/${basename(file)}`);
        callback();
      });
    },
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(SMTP_PORT, '127.0.0.1', resolve);
  });
}

// ---------------------------------------------------------------- fake Supabase (REST subset)

const rows = [];

async function mockSupabase(req, res, url) {
  const json = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(body === undefined ? undefined : JSON.stringify(body));
  };
  if (req.headers.apikey !== MOCK_KEY) return json(401, { message: 'Invalid API key' });

  const filters = [...url.searchParams].filter(([key]) => !['select', 'limit', 'order'].includes(key));
  const matches = (row) => filters.every(([key, expr]) => {
    const [op, ...rest] = expr.split('.');
    const value = rest.join('.');
    if (op === 'eq') return String(row[key]) === value;
    if (op === 'gte') return String(row[key]) >= value;
    return false;
  });

  if (req.method === 'GET') {
    const limit = Number(url.searchParams.get('limit') || 1000);
    const columns = (url.searchParams.get('select') || 'id').split(',');
    const found = rows.filter(matches).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
    return json(200, found.map((row) => Object.fromEntries(columns.map((c) => [c, row[c] ?? null]))));
  }

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');

  if (req.method === 'POST') {
    for (const required of ['name', 'email', 'message']) {
      if (!body[required]) return json(400, { message: `null value in column "${required}"` });
    }
    const row = { id: randomUUID(), created_at: new Date().toISOString(), status: 'new', ...body };
    rows.push(row);
    await saveRows();
    console.log(`  [fake db] stored enquiry ${row.id.slice(0, 8)} from ${row.email}`);
    return json(201, [{ id: row.id }]);
  }
  if (req.method === 'PATCH') {
    rows.filter(matches).forEach((row) => Object.assign(row, body));
    await saveRows();
    return json(204);
  }
  return json(405, { message: 'Method not allowed' });
}

async function saveRows() {
  await writeFile(join(OUTBOX, 'enquiries.json'), JSON.stringify(rows, null, 2));
}
