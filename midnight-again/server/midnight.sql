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

-- Optional Apple login (iPhone app). A player is a scrambled Apple ID number, a made-up name and saved progress:
-- no real name, no email, no age. Only the site's server key can read any of this.
create table if not exists public.midnight_players (
  id uuid primary key default gen_random_uuid(),
  apple text not null unique,
  code text not null unique,
  word smallint not null default 0,
  mask smallint not null default 0,
  save jsonb,
  rev int not null default 0,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create table if not exists public.midnight_sessions (
  hash text primary key,
  player uuid not null references public.midnight_players(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists midnight_sessions_player on public.midnight_sessions (player);
-- One row for two friends, the smaller id first. ok turns true when the second one says yes.
create table if not exists public.midnight_friends (
  a uuid not null references public.midnight_players(id) on delete cascade,
  b uuid not null references public.midnight_players(id) on delete cascade,
  asker uuid not null,
  ok boolean not null default false,
  at timestamptz not null default now(),
  primary key (a, b), check (a < b)
);
create index if not exists midnight_friends_b on public.midnight_friends (b);
-- "Come and play": the newest room one friend asked another into. Good for 15 minutes.
create table if not exists public.midnight_invites (
  host uuid not null references public.midnight_players(id) on delete cascade,
  guest uuid not null references public.midnight_players(id) on delete cascade,
  room text not null,
  at timestamptz not null default now(),
  primary key (host, guest)
);
create index if not exists midnight_invites_guest on public.midnight_invites (guest);
alter table public.midnight_players enable row level security;
alter table public.midnight_sessions enable row level security;
alter table public.midnight_friends enable row level security;
alter table public.midnight_invites enable row level security;
revoke all on public.midnight_players, public.midnight_sessions, public.midnight_friends, public.midnight_invites from anon, authenticated;

-- Somebody asks, or says yes to being asked. Returns 'friends', 'asked', 'full' or 'none'.
create or replace function public.midnight_befriend(p_me uuid, p_code text)
returns text language plpgsql set search_path = '' as $$
declare o uuid; x uuid; y uuid; known boolean; r public.midnight_friends;
begin
  select id into o from public.midnight_players where code = p_code;
  if o is null or o = p_me then return 'none'; end if;
  x := least(o, p_me); y := greatest(o, p_me);
  select * into r from public.midnight_friends where a = x and b = y for update;
  known := found;
  if known and r.ok then return 'friends'; end if;
  if not known and (select count(*) from public.midnight_friends where a = p_me or b = p_me) >= 60 then return 'full'; end if;
  insert into public.midnight_friends (a, b, asker) values (x, y, p_me)
    on conflict (a, b) do update set ok = public.midnight_friends.asker <> p_me, at = now()
    returning * into r;
  return case when r.ok then 'friends' else 'asked' end;
end $$;
-- Everybody on a player's list: friends, people who asked them, and any room they've been asked into.
create or replace function public.midnight_people(p_me uuid)
returns table (code text, word smallint, mask smallint, ok boolean, mine boolean, room text)
language sql stable set search_path = '' as $$
  select p.code, p.word, p.mask, f.ok, f.asker = p_me,
    case when f.ok then (select i.room from public.midnight_invites i where i.host = p.id and i.guest = p_me and i.at > now() - interval '15 minutes') end
  from public.midnight_friends f join public.midnight_players p on p.id = case when f.a = p_me then f.b else f.a end
  where (f.a = p_me or f.b = p_me) and (f.ok or f.at > now() - interval '7 days')
  order by f.at desc limit 60;
$$;
-- Only friends can ask each other into a room.
create or replace function public.midnight_invite(p_me uuid, p_code text, p_room text)
returns boolean language plpgsql set search_path = '' as $$
declare o uuid;
begin
  select id into o from public.midnight_players where code = p_code;
  if o is null or not exists (select 1 from public.midnight_friends where a = least(o, p_me) and b = greatest(o, p_me) and ok) then return false; end if;
  insert into public.midnight_invites (host, guest, room) values (p_me, o, p_room)
    on conflict (host, guest) do update set room = excluded.room, at = now();
  return true;
end $$;
create or replace function public.midnight_unfriend(p_me uuid, p_code text)
returns void language sql set search_path = '' as $$
  delete from public.midnight_invites i using public.midnight_players p where p.code = p_code and ((i.host = p_me and i.guest = p.id) or (i.host = p.id and i.guest = p_me));
  delete from public.midnight_friends f using public.midnight_players p where p.code = p_code and f.a = least(p.id, p_me) and f.b = greatest(p.id, p_me);
$$;
revoke all on function public.midnight_befriend(uuid, text), public.midnight_people(uuid), public.midnight_invite(uuid, text, text), public.midnight_unfriend(uuid, text) from public, anon, authenticated;
grant execute on function public.midnight_befriend(uuid, text), public.midnight_people(uuid), public.midnight_invite(uuid, text, text), public.midnight_unfriend(uuid, text) to service_role;

-- Accounts nobody has opened for two years go, with everything in them. Old invites and unanswered asks too.
delete from public.midnight_players where seen_at < now() - interval '2 years';
delete from public.midnight_invites where at < now() - interval '1 day';
delete from public.midnight_friends where not ok and at < now() - interval '7 days';
notify pgrst, 'reload schema';
