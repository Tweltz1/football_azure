-- Curbsy phone check: a confirmed phone number earns the "✓ Verified" badge. Only a salted hash of the number and its
-- last 4 digits are kept. One number backs one account; a banned account's row (and hash) stays, so the number can't
-- be reused. Texting stays off until the CURBSY_TWILIO_* secrets are set on the api function.
alter table public.junk_members add column if not exists phone_hash text;
alter table public.junk_members add column if not exists phone_tail text not null default '';
alter table public.junk_members add column if not exists phone_at timestamptz;
create index if not exists junk_members_phone_hash on public.junk_members (phone_hash) where phone_hash is not null;

-- Each code texted, for the per-account, per-number and daily caps (texts cost money).
create table if not exists public.junk_phone_sends (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  phone_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists junk_phone_sends_user on public.junk_phone_sends (user_id, created_at);
create index if not exists junk_phone_sends_hash on public.junk_phone_sends (phone_hash, created_at);
create index if not exists junk_phone_sends_at on public.junk_phone_sends (created_at);
alter table public.junk_phone_sends enable row level security;
revoke all on public.junk_phone_sends from anon, authenticated;
