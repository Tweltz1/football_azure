-- Fantasy Playoff Showdown purchases (App Store): League Passes (one per league) and team packs (kept by the buyer).
-- league_id is set when a pass is used on a league. API (service role) only.
create table if not exists public.playoff_purchases (
  transaction_id text primary key,
  user_id text not null,
  product_id text not null,
  league_id text,
  environment text not null default 'Production',
  bought_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index if not exists playoff_purchases_user on public.playoff_purchases (user_id);
alter table public.playoff_purchases enable row level security;
