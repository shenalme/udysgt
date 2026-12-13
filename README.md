# Sustainability Globe Technologies website

Static website for [sglobetech.co.uk](https://www.sglobetech.co.uk), hosted on Vercel, with a
contact form that:

- checks the sender is a person (Cloudflare Turnstile)
- saves each enquiry in Supabase (London)
- emails an alert to SGT and an automatic confirmation to the visitor (Microsoft 365)

| Folder / file | What it is |
|---|---|
| `public/` | The website pages, images, CSS and JavaScript that visitors see |
| `api/enquiry.js` | The contact-form handler (a Vercel function), including the email wording |
| `supabase/migrations/` | SQL that creates the `enquiries` table, run once in Supabase |
| `source/` | Python page generator: `python source/generate_site.py` rewrites `public/*.html` |
| `dev/dev-server.mjs` | Local test server (`npm run dev`) |
| `.env.example` | The list of settings the form needs. Real values go in Vercel, never in this repository |

**Setup and deployment:** see [SETUP.md](SETUP.md).

**Secrets:** this repository contains no keys or passwords. They are stored as Environment
Variables in Vercel, and in a local `.env` file for testing, which `.gitignore` keeps out of git.

## Local testing

```bash
npm install
npm run dev        # fake database and mail server; nothing is sent
```

Then open http://localhost:3000/contact.html. To test with the real services, copy `.env.example`
to `.env`, fill it in and run `npm run dev:real`.
