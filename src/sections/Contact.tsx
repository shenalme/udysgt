import { AnimatePresence, m } from 'motion/react';
import { useRef, useState } from 'react';
import { Kinetic } from '../components/Kinetic';
import { Logo } from '../components/Logo';
import { Arrow, Magnetic } from '../components/Magnetic';
import { company, contact } from '../content';
import { scrollToId } from '../lib/scroll';

type Fields = { name: string; email: string; org: string; message: string };
const EMPTY: Fields = { name: '', email: '', org: '', message: '' };
// Length caps keep payloads small and stop abuse of the endpoint; enforced in the UI and on submit.
const MAX: Record<keyof Fields, number> = { name: 120, email: 254, org: 160, message: 4000 };
const MIN_FILL_MS = 2500; // bots tend to submit instantly

export function Contact() {
  const [f, setF] = useState<Fields>(EMPTY);
  const [topics, setTopics] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [shownAt] = useState(() => Date.now());
  const honeypot = useRef<HTMLInputElement>(null);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((s) => ({ ...s, [k]: e.target.value.slice(0, MAX[k]) }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!f.name.trim()) e.name = 'Please add your name.';
    if (f.email.length > MAX.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Please add a valid email.';
    if (f.message.trim().length < 10) e.message = 'A sentence or two helps us respond well.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (state === 'sending' || !validate()) return;
    // Spam guards: a hidden field humans never fill, and a minimum time on the form.
    if (honeypot.current?.value || Date.now() - shownAt < MIN_FILL_MS) { setState('done'); return; }
    setState('sending');
    const clean = (v: string, k: keyof Fields) => v.trim().slice(0, MAX[k]);
    const payload = {
      name: clean(f.name, 'name'), email: clean(f.email, 'email'), org: clean(f.org, 'org'), message: clean(f.message, 'message'),
      interests: topics.filter((t) => contact.interests.includes(t)),
    };
    try {
      if (company.formEndpoint) {
        const res = await fetch(company.formEndpoint, {
          method: 'POST',
          credentials: 'omit',
          referrerPolicy: 'strict-origin-when-cross-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(String(res.status));
      } else {
        // No backend configured: hand the enquiry to the visitor's mail app.
        const p = payload;
        const body = `${p.message}\n\n— ${p.name}${p.org ? `, ${p.org}` : ''}\n${p.email}${p.interests.length ? `\nInterests: ${p.interests.join(', ')}` : ''}`;
        window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(`Enquiry — ${p.org || p.name}`)}&body=${encodeURIComponent(body)}`;
      }
      setState('done');
    } catch {
      setState('error');
    }
  };

  return (
      <section id="contact" className="section contact" aria-labelledby="contact-title">
        <div className="contact__left">
          <span className="label">{contact.label}</span>
          <Kinetic id="contact-title" className="h2" text={"Let's engineer\nwhat comes next."} highlight={['next']} />
          <a className="contact__email" href={`mailto:${company.email}`} data-cursor>
            {company.email} <Arrow />
          </a>
          <address className="contact__address">
          <dl className="contact__meta">
            <div>
              <dt className="mono">Company</dt>
              <dd>{company.name}</dd>
            </div>
            <div>
              <dt className="mono">Network</dt>
              <dd><a href={company.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></dd>
            </div>
            <div>
              <dt className="mono">Registered</dt>
              <dd>{company.registration}</dd>
            </div>
            <div>
              <dt className="mono">Location</dt>
              <dd>{company.address}</dd>
            </div>
          </dl>
          </address>
        </div>

        <div>
          <AnimatePresence mode="wait">
            {state === 'done' ? (
              <m.div key="done" className="form form__done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} role="status">
                <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <m.circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="1.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1 }} />
                  <m.path d="M20 33l8 8 16-17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.6 }} />
                </svg>
                <h3 className="card__title">Thank you.</h3>
                <p className="lede">{company.formEndpoint ? "We've received your enquiry and will be in touch shortly." : 'Your email app should open with the enquiry ready to send.'}</p>
                <Magnetic variant="ghost" size="sm" onClick={() => { setF(EMPTY); setTopics([]); setState('idle'); }}>New enquiry</Magnetic>
              </m.div>
            ) : (
              <m.form key="form" className="form" onSubmit={submit} noValidate exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }} aria-label="Enquiry form">
                <div className="hp" aria-hidden="true">
                  <label htmlFor="website">Leave this field empty</label>
                  <input ref={honeypot} id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <div className="form__row">
                  <Field id="name" label="Name" value={f.name} onChange={set('name')} error={errors.name} autoComplete="name" />
                  <Field id="email" label="Email" type="email" value={f.email} onChange={set('email')} error={errors.email} autoComplete="email" />
                </div>
                <Field id="org" label="Organisation (optional)" value={f.org} onChange={set('org')} autoComplete="organization" />
                <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="mono" style={{ color: 'var(--faint)', marginBottom: '0.4rem' }}>Area of interest</legend>
                  <div className="interests">
                    {contact.interests.map((t) => (
                      <button key={t} type="button" className="interest" aria-pressed={topics.includes(t)} onClick={() => setTopics((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}>
                        {t}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Field id="message" label="Message" textarea value={f.message} onChange={set('message')} error={errors.message} />
                <div className="form__foot">
                  <span className="form__note" role={state === 'error' ? 'alert' : undefined}>
                    {state === 'error' ? `Something went wrong — please email ${company.email}.` : 'We reply within two working days.'}
                  </span>
                  <Magnetic type="submit" disabled={state === 'sending'}>
                    {state === 'sending' ? 'Sending…' : 'Send enquiry'} <Arrow />
                  </Magnetic>
                </div>
              </m.form>
            )}
          </AnimatePresence>
        </div>
      </section>
  );
}

export function Footer() {
  const [logoIn, setLogoIn] = useState(false);
  return (
    <footer className="footer">
      <m.div className={logoIn ? 'is-in' : ''} onViewportEnter={() => setLogoIn(true)} viewport={{ once: true }}>
        <Logo className="logo--deferred" />
      </m.div>
      <span className="mono">© {new Date().getFullYear()} {company.name}</span>
      <button className="mono" onClick={() => scrollToId('top')} data-cursor>Back to top ↑</button>
    </footer>
  );
}

function Field(props: {
  id: string; label: string; value: string; error?: string; type?: string; textarea?: boolean; autoComplete?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}) {
  const { id, label, value, error, type = 'text', textarea, autoComplete, onChange } = props;
  const common = { id, name: id, value, onChange, maxLength: MAX[id as keyof Fields], 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-err` : undefined, autoComplete };
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id} className="mono">{label}</label>
      {textarea ? <textarea rows={4} {...common} /> : <input type={type} {...common} />}
      {error && <span id={`${id}-err`} className="field__err">{error}</span>}
    </div>
  );
}
