-- Playoff leagues (the January NFL playoff fantasy league): one JSON document per league, a member list for
-- "my leagues" lookups, and a version for safe concurrent saves during the draft. Separate from the regular
-- auction leagues table.
create table if not exists public.playoff_leagues (
  id text primary key,
  commissioner_id uuid not null references auth.users (id) on delete cascade,
  members text[] not null default '{}',
  data jsonb not null,
  version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists playoff_leagues_members_idx on public.playoff_leagues using gin (members);

-- Only the API (service role) reads or writes it.
alter table public.playoff_leagues enable row level security;
revoke all on public.playoff_leagues from anon, authenticated;
