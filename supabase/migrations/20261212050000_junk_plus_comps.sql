-- Free ("comp") Curbsy Plus that the person running Curbsy gives someone, such as the owner or a tester.
-- It is not an Apple purchase: no money and no Apple transaction are involved. The API treats an active row
-- here the same as a paid Plus subscription. expires_at null = never runs out.
-- Grant or revoke with the "Curbsy comp Plus" GitHub Action (.github/workflows/curbsy-comp-plus.yml).
create table if not exists public.junk_plus_comps (
  user_id uuid primary key,
  note text not null default '',
  expires_at timestamptz,
  granted_at timestamptz not null default now()
);

alter table public.junk_plus_comps enable row level security;
revoke all on public.junk_plus_comps from anon, authenticated;
