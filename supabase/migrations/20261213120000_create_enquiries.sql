-- SGT website enquiries
-- Run once in your Supabase project: Dashboard → SQL Editor → paste this file → Run.
--
-- Who can access this table:
--   * The website's Vercel function, using your project's SECRET key (server-side only).
--   * You, in the Supabase dashboard (Table Editor → enquiries).
--   * Nobody else. The public "anon"/publishable key has no access at all, so the
--     table cannot be read or written directly from a browser.

create table if not exists public.enquiries (
  id                    uuid primary key default gen_random_uuid(),
  created_at            timestamptz not null default now(),

  -- What the visitor typed (lengths match the limits on the website form)
  name                  text not null check (char_length(name) between 1 and 120),
  email                 text not null check (char_length(email) between 3 and 200),
  organisation          text check (char_length(organisation) <= 200),
  service               text check (char_length(service) <= 40),
  service_label         text check (char_length(service_label) <= 120),
  message               text not null check (char_length(message) between 20 and 6000),
  timescale             text check (char_length(timescale) <= 160),

  -- One-way hash of the sender's IP address, used only to slow down spam
  -- (max 5 enquiries per hour from one address). The raw IP is never stored.
  ip_hash               text check (char_length(ip_hash) <= 64),

  -- Email delivery tracking, filled in by the website function
  notified_at           timestamptz,           -- alert sent to SGT
  confirmation_sent_at  timestamptz,           -- automatic reply sent to the visitor
  email_error           text check (char_length(email_error) <= 1000),

  -- For your own follow-up; change it in the Table Editor as you work through enquiries
  status                text not null default 'new'
                        check (status in ('new', 'in_progress', 'replied', 'closed', 'spam'))
);

comment on table public.enquiries is
  'Project enquiries submitted through the contact form on sglobetech.co.uk.';

create index if not exists enquiries_created_at_idx
  on public.enquiries (created_at desc);

create index if not exists enquiries_ip_hash_created_at_idx
  on public.enquiries (ip_hash, created_at desc);

-- Lock the table down. Row Level Security is on and no policies are created,
-- so the publishable/anon key and signed-in users get nothing.
alter table public.enquiries enable row level security;

revoke all on table public.enquiries from anon, authenticated;
grant select, insert, update, delete on table public.enquiries to service_role;
