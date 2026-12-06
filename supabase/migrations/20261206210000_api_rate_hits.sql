-- Per-network limits for things a script could guess (playoff league codes first). Only the API (service role)
-- reads or writes it; the key is a hash of the kind, the day and the network address, never the address itself.
create table if not exists public.api_rate_hits (
  id bigint generated always as identity primary key,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists api_rate_hits_key_at on public.api_rate_hits (key, at);
alter table public.api_rate_hits enable row level security;
revoke all on public.api_rate_hits from anon, authenticated;
