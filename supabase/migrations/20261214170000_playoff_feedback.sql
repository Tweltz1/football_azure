-- Fantasy Playoff Showdown "Send feedback" (Leagues screen): ideas and problems people send.
-- Written only by the api function (service role); the daily review reads it. No public access.
create table if not exists public.playoff_feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null,
  name text,
  email text,
  kind text not null check (kind in ('idea', 'problem')),
  message text not null check (char_length(message) between 1 and 2000),
  league_id text,
  league_name text,
  source text not null default 'web' check (source in ('app', 'web')),
  app_version text,
  user_agent text,
  emailed_at timestamptz,
  -- Set by the daily review once handled: 'new' -> 'done' (fixed or answered) or 'skip' (not doing it).
  status text not null default 'new' check (status in ('new', 'done', 'skip')),
  note text
);
create index if not exists playoff_feedback_created on public.playoff_feedback (created_at desc);
create index if not exists playoff_feedback_user on public.playoff_feedback (user_id, created_at desc);
alter table public.playoff_feedback enable row level security;
revoke all on public.playoff_feedback from anon, authenticated;
