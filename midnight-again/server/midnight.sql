-- Echoes strangers leave for each other in Midnight Again. No names, no accounts, no addresses.
create table if not exists public.midnight_echoes (
  id uuid primary key default gen_random_uuid(),
  ride smallint not null,
  word smallint not null,
  mask smallint not null,
  track jsonb not null,
  tag text not null,
  helped int not null default 0,
  thanks int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists midnight_echoes_ride on public.midnight_echoes (ride, created_at desc);
create index if not exists midnight_echoes_tag on public.midnight_echoes (tag, created_at desc);
alter table public.midnight_echoes enable row level security;
revoke all on public.midnight_echoes from anon, authenticated;

-- One of the 200 newest echoes on a ride, never your own.
create or replace function public.midnight_pick(p_ride int, p_not text)
returns table (id uuid, word smallint, mask smallint, track jsonb)
language sql stable set search_path = '' as $$
  select e.id, e.word, e.mask, e.track from (
    select * from public.midnight_echoes m where m.ride = p_ride and m.tag <> p_not order by m.created_at desc limit 200
  ) e order by random() limit 1;
$$;
create or replace function public.midnight_used(p_id uuid, p_thanks boolean)
returns void language sql set search_path = '' as $$
  update public.midnight_echoes set helped = helped + (case when p_thanks then 0 else 1 end), thanks = thanks + (case when p_thanks then 1 else 0 end) where id = p_id;
$$;
revoke all on function public.midnight_pick(int, text) from public, anon, authenticated;
revoke all on function public.midnight_used(uuid, boolean) from public, anon, authenticated;
grant execute on function public.midnight_pick(int, text) to service_role;
grant execute on function public.midnight_used(uuid, boolean) to service_role;

delete from public.midnight_echoes where created_at < now() - interval '120 days';
