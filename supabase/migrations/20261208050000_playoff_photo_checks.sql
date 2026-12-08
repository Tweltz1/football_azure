-- Fantasy Playoff Showdown chat photos: one row per Google Cloud Vision image check (spend guard + monthly count).
-- Only the API (service role) reads or writes it.
create table if not exists public.playoff_photo_checks (
  id bigserial primary key,
  at timestamptz not null default now(),
  user_id text not null,
  league_id text not null
);
create index if not exists playoff_photo_checks_at on public.playoff_photo_checks (at);
alter table public.playoff_photo_checks enable row level security;
