-- Fantasy Playoff Showdown pick reactions (fire / laugh / trash): one per person per pick.
-- Kept out of the league row so taps during a live draft don't churn saves and backups. API (service role) only.
create table if not exists public.playoff_reactions (
  league_id text not null,
  pick_n integer not null,
  player_id text not null,
  user_id text not null,
  kind text not null check (kind in ('fire', 'laugh', 'trash')),
  at timestamptz not null default now(),
  primary key (league_id, pick_n, user_id)
);
alter table public.playoff_reactions enable row level security;
