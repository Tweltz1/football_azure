-- Hood League iPhone alerts: one row per phone that turned on notifications in the Hood League app.
-- Used for "the draft room is open", "a new season started", the weekly start/sit and the August
-- "run it back" reminder. Rows go away with the account (cascade) or when Apple says a token is dead.
create table if not exists public.league_push_tokens (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  sandbox boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists league_push_tokens_user on public.league_push_tokens (user_id);

-- Only the API (service role) reads or writes it.
alter table public.league_push_tokens enable row level security;
