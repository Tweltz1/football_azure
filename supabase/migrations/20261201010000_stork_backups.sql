-- Stork View: optional sign-in backup of the sleep log and settings (one row per account).
-- Only the API (service role) reads and writes it; RLS on with no policies keeps the site key out.
create table if not exists public.stork_backups (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.stork_backups enable row level security;
