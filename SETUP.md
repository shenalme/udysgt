# SGT website: going live with the enquiry form

When someone sends the contact form:

1. Cloudflare Turnstile quietly checks that a person, not a script, is sending it.
2. The enquiry is saved in your **Supabase** database (table `enquiries`).
3. An alert email goes to **udy@sglobetech.co.uk**. Press Reply to answer the visitor directly.
4. The visitor gets an automatic **confirmation email** with a reference number.

The emails are sent from a **separate website mailbox** on your Microsoft 365 (from GoDaddy). The
website and the small `/api/enquiry` function run on **Vercel**, in its London region, where
sglobetech.co.uk already points.

```
public/                     the website (what visitors see)
api/enquiry.js              the form handler: checks, limits, Supabase, emails (email wording is in here)
supabase/migrations/…sql    creates the enquiries table (run once)
.env.example                list of settings the function needs
dev/dev-server.mjs          local test server
source/                     page generator (python source/generate_site.py rewrites public/*.html)
```

You need Node.js 20 or newer for local testing and deploying.

---

## 0. Turn on two-factor sign-in everywhere (do this first)

Each of these accounts can expose either the enquiries or the email, so protect each one with
two-factor sign-in (an authenticator app is best):

- **Supabase:** Account → Security
- **Vercel:** Account Settings → Authentication
- **Cloudflare:** My Profile → Authentication
- **GoDaddy** (domain and email): Account Settings → Login & PIN → 2-Step Verification
- **Microsoft 365, for udy@:** if GoDaddy's dashboard offers it, turn on multi-factor sign-in for your
  personal mailbox

## 1. Supabase: create the database (about 5 minutes)

1. Sign up at <https://supabase.com> and create a **New project**.
   - Name: `sgt-website`
   - Region: **West EU (London)**. The privacy page says enquiries are stored in London, so this must match.
   - Save the database password somewhere safe. The website doesn't need it.
2. When the project is ready, open **SQL Editor → New query**. Paste the whole of
   `supabase/migrations/20261213120000_create_enquiries.sql` and press **Run**.
   You should see "Success. No rows returned".
3. Open **Project Settings → API Keys** and note two values:
   - **Project URL**, for example `https://abcdefghijkl.supabase.co`. This is `SUPABASE_URL`.
   - A **Secret key** (`sb_secret_…`; create one called `vercel-website` if none is listed).
     This is `SUPABASE_SECRET_KEY`.

> The secret key gives full access to this database, so it only ever goes into Vercel's settings
> and your local `.env`, never into the website's HTML or JavaScript. The table is locked so the
> public ("anon"/publishable) key can't read or write it. If the secret key ever leaks, revoke it
> under API Keys, create a new one and update Vercel.

## 2. A separate mailbox for the website (don't use udy@)

The function has to store a mailbox password and use "SMTP AUTH" sign-in, which skips multi-factor
checks. udy@ is shown on every page of the site, so attackers already know to target it. Use a
mailbox that exists only for the website:

1. In GoDaddy, add one more **Microsoft 365 mailbox**, for example `website@sglobetech.co.uk`.
   This needs one more email plan from GoDaddy. Don't show this address anywhere on the website.
2. Give it a **long random password** (24+ characters, from a password manager) that isn't used anywhere else.
3. Switch **SMTP Authentication on for this mailbox only**: <https://productivity.godaddy.com>
   (Email & Office Dashboard) → **Manage** next to *website@* → **Advanced Settings** →
   **SMTP Authentication: On**. Leave it **off** for udy@ and every other mailbox.
   If you can't find the switch, ask GoDaddy support to *"enable SMTP AUTH for the
   website@sglobetech.co.uk mailbox only"*.
4. If GoDaddy forces multi-factor sign-in on the new mailbox, create an **app password** for it
   (Microsoft account → Security info → Add sign-in method → App password) and use that as `SMTP_PASS`.

Alerts then arrive in udy@ *from* website@, with Reply-To set to the visitor. Confirmations go to
visitors *from* website@, and their replies go to udy@.

If this mailbox ever gets blocked for sending, or its password leaks, only the website emails are
affected. Change the password in GoDaddy and update `SMTP_PASS` in Vercel.

> Microsoft is phasing out SMTP AUTH sign-in. It is off by default from December 2026, and a final
> switch-off date will be announced in the second half of 2027. When that comes, only the sending
> part of `api/enquiry.js` needs changing, to Microsoft Graph or an email service such as Brevo.

## 3. Cloudflare Turnstile: the human check (free, about 5 minutes)

1. Create a free account at <https://dash.cloudflare.com> (no need to move your domain to Cloudflare).
2. Go to **Turnstile → Add widget**:
   - Widget name: `SGT website`
   - Hostnames: `sglobetech.co.uk` and `www.sglobetech.co.uk`
   - Widget mode: **Managed**
3. Copy the **Site key** (`TURNSTILE_SITE_KEY`, which is public) and the **Secret key**
   (`TURNSTILE_SECRET_KEY`, which is private).

Most visitors never see anything. Cloudflare shows a tick-box only when a visit looks suspicious.
If `TURNSTILE_SECRET_KEY` is missing, the check is switched **off** and the Vercel logs say so.

## 4. Test on your computer with the real settings (recommended)

In this folder:

```bash
npm install
```

```bash
cp .env.example .env
```

Open `.env` and fill in the Supabase, mailbox and Turnstile values. Turnstile only accepts the
hostnames from step 3.2, so **for local testing** use Cloudflare's test keys:
`TURNSTILE_SITE_KEY=1x00000000000000000000AA` and
`TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`. Then run:

```bash
npm run dev:real
```

Open <http://localhost:3000/contact.html>, send an enquiry **using your own email address**, and check:

- Supabase → **Table Editor → enquiries** shows the new row
- udy@sglobetech.co.uk received the alert, from website@
- your address received the confirmation

If something fails, the terminal and the row's `email_error` column show the reason:

| Error contains | Meaning / fix |
|---|---|
| `535 5.7.139` … `SmtpClientAuthentication is disabled` | SMTP Authentication is still off for the website mailbox (step 2.3) |
| `535 5.7.3 Authentication unsuccessful` | Wrong password, or an app password is needed (step 2.4) |
| `554 5.2.252 SendAsDenied` | `MAIL_FROM` must be the same address as `SMTP_USER` |
| `HTTP 401` from Supabase | Wrong `SUPABASE_SECRET_KEY` |
| `HTTP 404` … `enquiries` | The SQL in step 1.2 hasn't been run yet |
| Page says *"could not confirm … sent by a person"* | Turnstile keys don't match, or the hostname isn't on the widget (step 3.2). The log line `Turnstile check failed:` gives the reason |

To try the form **without** any real accounts (fake database and mail server, nothing is sent),
run `npm run dev` instead. The "sent" emails are saved in `dev/outbox/` and can be opened in Mail.

## 5. Deploy through GitHub → Vercel

Your GitHub repository is already connected to the Vercel project that serves sglobetech.co.uk.
Every push to the main branch publishes the site. So: add the settings to Vercel first, then
replace the repository's files with these and push.

### 5.1 Add the settings in Vercel (before pushing)

Vercel only reads settings when it builds, so add them first. Go to Vercel → your project →
**Settings → Environment Variables** and add each one with Environment set to **Production only**,
so preview links can't send real emails. Tick **Sensitive** where shown.

| Name | Value | Sensitive? |
|---|---|---|
| `SUPABASE_URL` | your Project URL | |
| `SUPABASE_SECRET_KEY` | `sb_secret_…` | ✅ |
| `SMTP_USER` | `website@sglobetech.co.uk` | |
| `SMTP_PASS` | the website mailbox password | ✅ |
| `MAIL_FROM` | `website@sglobetech.co.uk` | |
| `ENQUIRY_TO` | `udy@sglobetech.co.uk` | |
| `TURNSTILE_SITE_KEY` | from step 3 (the real one, not the test key) | |
| `TURNSTILE_SECRET_KEY` | from step 3 (the real one) | ✅ |
| `IP_HASH_SALT` | any long random text (optional) | ✅ |

These values live **only** in Vercel, and in a local `.env` file if you test on your computer.
They never go into GitHub: `.gitignore` keeps `.env` out of every commit.

### 5.2 Check the project's build settings

Vercel → **Settings → Build and Deployment**:

- **Framework Preset:** Other. If you're replacing the earlier React/Vite site, this currently says
  *Vite*: change it to *Other* (`vercel.json` also forces this).
- **Root Directory:** the folder in your repository where these files will go. If they sit at the
  top of the repository (usual), leave it empty.
- **Build Command / Output Directory / Install Command:** leave the overrides **off**. `vercel.json`
  in this project sets them: it serves `public/`, runs `api/enquiry.js` in **London (lhr1)**,
  and adds basic security headers.
- **Node.js Version:** 20.x or newer

### 5.3 Put these files in your repository

The new layout serves only `public/` (the pages) and `api/` (the form handler). Remove the old
site's files so nothing stale is left behind. Keep the hidden `.git` folder, and anything else
you know the repository needs.

**Using GitHub Desktop (no command line):**

1. In GitHub Desktop, open your website repository (or **File → Clone repository** if it isn't on
   this Mac yet), then choose **Repository → Show in Finder**.
2. In Finder, press **Cmd + Shift + .** to show hidden files.
3. Delete the old website files, but **not** the `.git` folder.
4. Copy **everything** from this unzipped folder into the repository folder, including the hidden
   files `.gitignore`, `.vercelignore` and `.env.example`.
5. Back in GitHub Desktop, check the list of changed files: there must be **no `.env`** and
   **no `node_modules`**. Enter a summary like *Add enquiry form*, click **Commit to main**, then
   **Push origin**.

**Using Terminal:** (the first `git` command may ask to install Apple's command line tools; click Install)

```bash
cd ~/path/to/your-website-repo
```

```bash
git pull
```

Delete the old site files, then copy the new ones in (the `/.` copies hidden files too):

```bash
cp -R ~/Downloads/sgt-website/. .
```

```bash
git add -A
```

```bash
git status
```

Check that list: no `.env`, no `node_modules`. Then:

```bash
git commit -m "Add enquiry form with Supabase, Turnstile and email confirmations"
```

```bash
git push
```

### 5.4 Watch it go live

Vercel → **Deployments**: the newest deployment should reach **Ready** within a minute or two.
If it fails, open it and read the **Build Logs**.

*Want to look before it goes live?* Push to a new branch instead of main. Vercel builds a
**Preview** link where you can check the pages. The form on a preview link will say it couldn't
send, because the settings are Production-only and Turnstile only accepts your real domain. That's
expected. Merge into main to go live.

**Firewall rule (recommended):** Vercel → **Project → Firewall → Configure → New Rule**:

- If **Request Path** *equals* `/api/enquiry`
- then **Rate Limit**: 10 requests per 60 seconds per IP, action **Deny**

This turns away floods before they use any of your function's time. It's in the Firewall
section if your Vercel plan includes rate limiting.

## 6. Check the live site

1. Open <https://www.sglobetech.co.uk/contact.html> and send a test enquiry to your own address.
2. Check the Supabase table, the udy@ inbox and your inbox, as in step 4.
3. If something fails, open Vercel → **Project → Logs**, filter by `/api/enquiry`, and look for
   lines that start with `[enquiry]`.

## How the form protects itself

| Protection | What it stops |
|---|---|
| Cloudflare Turnstile, checked on the server | Scripts and bots sending enquiries |
| 5 per hour per connection | One person or bot flooding the form |
| Site-wide: after **20** in an hour, enquiries are saved **without emails**, and udy@ gets one warning | A flood turning the mailbox into a spam sender, or burying udy@ in alerts |
| Site-wide: after **100** in an hour, new enquiries are refused | The database being filled with junk |
| Confirmation never repeats the visitor's message, and the greeting uses only a plain first name | The form being used to send spam or links to other people |
| Names must be letters only (no digits, symbols or web addresses) | Spam text in the name field |
| Request must come from your own site | Other websites submitting the form through visitors' browsers |
| Supabase table invisible to the public key, and secrets only in Vercel | Reading the enquiries from outside |
| IP addresses stored only as a keyed code | Anyone reading the table recovering visitors' IP addresses |

The limits can be changed with `MAX_PER_CONNECTION_PER_HOUR`, `MAX_EMAILED_PER_HOUR` and
`MAX_STORED_PER_HOUR` in Vercel.

## Day to day

- **See enquiries:** Supabase → Table Editor → `enquiries`, newest first. Use the `status` column
  (`new`, `in_progress`, `replied`, `closed`, `spam`) to track follow-up. Rows whose `email_error`
  says *"emails skipped"* arrived during a flood and need checking by hand.
- **Answer an enquiry:** reply to the alert email; it goes straight to the visitor.
- **Alerts contain text typed by strangers.** They arrive from your own website mailbox, so they
  can look trustworthy, but don't click links in an enquiry unless you expect them.
- **Delete an enquiry** (for example when someone asks): select the row in the Table Editor → Delete.
- **Change the email wording:** edit `notificationEmail()` / `confirmationEmail()` in
  `api/enquiry.js`, then deploy again.

## Decide before launch

- **How long to keep enquiries.** The privacy page says people can ask for theirs to be deleted, but
  doesn't state a retention period. Add one if you have a policy (`source/generate_site.py`, privacy section).
- **Vercel plan:** Vercel's free Hobby plan is for non-commercial use, so a company website
  normally needs the Pro plan. Check which plan the existing project is on.
