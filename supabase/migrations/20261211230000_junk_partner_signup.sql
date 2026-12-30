-- Curbsy advertisers sign themselves up (weltzcraft.com/curbsy/advertise or the app's "Advertise your business").
-- The weltzcraft.com site (service key) writes these; Tyler approves each one by email, then the business pays
-- monthly through Stripe (Weltzcraft Studios account) and the listing turns on. Rows added by hand keep working:
-- status defaults to 'active' and only `active` decides what the app shows.
alter table public.junk_partners add column if not exists status text not null default 'active'
  check (status in ('pending', 'approved', 'active', 'ended', 'declined'));
alter table public.junk_partners add column if not exists email text not null default '';
alter table public.junk_partners add column if not exists contact text not null default '';
alter table public.junk_partners add column if not exists town text not null default '';
alter table public.junk_partners add column if not exists price_cents integer not null default 0;
alter table public.junk_partners add column if not exists stripe_customer text;
alter table public.junk_partners add column if not exists stripe_subscription text;
alter table public.junk_partners add column if not exists decided_at timestamptz;
alter table public.junk_partners add column if not exists paid_at timestamptz;
alter table public.junk_partners add column if not exists report_at timestamptz;
create index if not exists junk_partners_status on public.junk_partners (status);
