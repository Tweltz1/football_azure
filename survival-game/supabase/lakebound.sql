-- Lakebound saves: one row per account. Safe to run again.
create table if not exists public.lakebound_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text,
  data jsonb not null,
  play_seconds integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists lakebound_saves_name_key on public.lakebound_saves (lower(name)) where name is not null;

alter table public.lakebound_saves enable row level security;
revoke all on public.lakebound_saves from anon;
grant select, insert, update, delete on public.lakebound_saves to authenticated;

drop policy if exists lakebound_saves_own_select on public.lakebound_saves;
drop policy if exists lakebound_saves_own_insert on public.lakebound_saves;
drop policy if exists lakebound_saves_own_update on public.lakebound_saves;
drop policy if exists lakebound_saves_own_delete on public.lakebound_saves;
create policy lakebound_saves_own_select on public.lakebound_saves for select to authenticated using (user_id = (select auth.uid()));
create policy lakebound_saves_own_insert on public.lakebound_saves for insert to authenticated with check (user_id = (select auth.uid()));
create policy lakebound_saves_own_update on public.lakebound_saves for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy lakebound_saves_own_delete on public.lakebound_saves for delete to authenticated using (user_id = (select auth.uid()));

-- Size and write-rate guard: a save is at most 256 KB and can be written at most every 5 seconds.
create or replace function public.lakebound_saves_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if octet_length(new.data::text) > 262144 then
    raise exception 'save too large';
  end if;
  if new.name is not null and regexp_replace(lower(new.name), '[^a-z]', '', 'g') ~ '(admin|moderator|hearthreach|weltzcraft|support|system|official|fuck|shit|bitch|cunt|nigg|fagg|rape|nazi|hitler|penis|vagina|whore|slut|dick|cock|pussy|porn)' then
    raise exception 'bad name';
  end if;
  if new.name is not null and (char_length(new.name) < 3 or char_length(new.name) > 16 or new.name !~ '^[A-Za-z0-9 ]+$') then
    raise exception 'bad name';
  end if;
  if tg_op = 'UPDATE' and old.updated_at > now() - interval '5 seconds' then
    raise exception 'saving too often';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.lakebound_saves_guard() from public, anon, authenticated;
drop trigger if exists lakebound_saves_guard on public.lakebound_saves;
create trigger lakebound_saves_guard before insert or update on public.lakebound_saves
  for each row execute function public.lakebound_saves_guard();

-- User names are unique across all players (see lakebound_saves_name_key). This lets the
-- character creator say whether a name is free before the player commits to it. It answers
-- only yes or no for one exact name, and names are public in the game anyway.
create or replace function public.lakebound_name_free(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select char_length(p_name) between 3 and 16
    and not exists (select 1 from public.lakebound_saves s where lower(s.name) = lower(trim(p_name)));
$$;
revoke all on function public.lakebound_name_free(text) from public;
grant execute on function public.lakebound_name_free(text) to anon, authenticated;

-- ===== Online play: friends, reports and the live world channels =====

-- Friends: one row per request. status 'pending' until the other player accepts.
create table if not exists public.lakebound_friends (
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
alter table public.lakebound_friends enable row level security;
revoke all on public.lakebound_friends from anon, authenticated;
-- All reads and writes go through the functions below, which only touch the caller's own rows.

create or replace function public.lakebound_friend_request(p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); them uuid; n int;
begin
  if me is null then return 'sign in'; end if;
  if exists (select 1 from public.lakebound_bans where user_id = me) then return 'Online play is off for this account.'; end if;
  select user_id into them from public.lakebound_saves where lower(name) = lower(trim(p_name));
  if them is null then return 'no such player'; end if;
  if them = me then return 'that is you'; end if;
  select count(*) into n from public.lakebound_friends where user_id = me;
  if n >= 100 then return 'friends list full'; end if;
  if exists (select 1 from public.lakebound_friends where user_id = them and friend_id = me) then
    update public.lakebound_friends set status = 'accepted' where user_id = them and friend_id = me;
    insert into public.lakebound_friends (user_id, friend_id, status) values (me, them, 'accepted')
      on conflict (user_id, friend_id) do update set status = 'accepted';
    return 'friends';
  end if;
  insert into public.lakebound_friends (user_id, friend_id) values (me, them) on conflict do nothing;
  return 'sent';
end $$;

-- The caller's friends and requests, by name. dir: 'out' = I asked, 'in' = they asked, 'both' = friends.
create or replace function public.lakebound_friend_list() returns table (name text, dir text)
language sql stable security definer set search_path = '' as $$
  select s.name, case when f.status = 'accepted' then 'both' else 'out' end
    from public.lakebound_friends f join public.lakebound_saves s on s.user_id = f.friend_id
    where f.user_id = auth.uid()
  union all
  select s.name, 'in'
    from public.lakebound_friends f join public.lakebound_saves s on s.user_id = f.user_id
    where f.friend_id = auth.uid() and f.status = 'pending'
      and not exists (select 1 from public.lakebound_friends g where g.user_id = auth.uid() and g.friend_id = f.user_id);
$$;

create or replace function public.lakebound_friend_remove(p_name text) returns void
language sql security definer set search_path = '' as $$
  delete from public.lakebound_friends f using public.lakebound_saves s
   where s.user_id in (f.user_id, f.friend_id) and lower(s.name) = lower(trim(p_name))
     and auth.uid() in (f.user_id, f.friend_id) and s.user_id <> auth.uid();
$$;
revoke all on function public.lakebound_friend_request(text) from public, anon;
revoke all on function public.lakebound_friend_list() from public, anon;
revoke all on function public.lakebound_friend_remove(text) from public, anon;
grant execute on function public.lakebound_friend_request(text) to authenticated;
grant execute on function public.lakebound_friend_list() to authenticated;
grant execute on function public.lakebound_friend_remove(text) to authenticated;

-- Reports of chat or behaviour; Tyler reads them in the daily review. Insert only, 20 a day each.
create table if not exists public.lakebound_reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_name text not null check (char_length(target_name) <= 16),
  said text check (char_length(said) <= 300),
  world int,
  created_at timestamptz not null default now()
);
alter table public.lakebound_reports enable row level security;
revoke all on public.lakebound_reports from anon, authenticated;
grant insert (target_name, said, world) on public.lakebound_reports to authenticated;
-- Counted by a definer function: players can't read the table, so a plain count in the policy would always be 0.
create or replace function public.lakebound_reports_today() returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.lakebound_reports where reporter = auth.uid() and created_at > now() - interval '1 day';
$$;
revoke all on function public.lakebound_reports_today() from public, anon;
grant execute on function public.lakebound_reports_today() to authenticated;
drop policy if exists lakebound_reports_insert on public.lakebound_reports;
create policy lakebound_reports_insert on public.lakebound_reports for insert to authenticated
  with check (reporter = (select auth.uid()) and public.lakebound_reports_today() < 20);

-- Players stopped from online play after reports (worlds, chat, friends, trading). Set and lifted with the
-- "Hearthreach ban" workflow (hearthreach-ban.yml). Their own single-player game and save are untouched.
create table if not exists public.lakebound_bans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text,
  reason text check (char_length(reason) <= 300),
  created_at timestamptz not null default now()
);
alter table public.lakebound_bans enable row level security;
revoke all on public.lakebound_bans from anon, authenticated;
-- True when the signed-in player is stopped from online play (the game can ask, and the policies below use it).
create or replace function public.lakebound_banned() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lakebound_bans where user_id = auth.uid());
$$;
revoke all on function public.lakebound_banned() from public, anon;
grant execute on function public.lakebound_banned() to authenticated;

-- Live world channels (Supabase Realtime, private): only signed-in players may listen or send,
-- only on Hearthreach topics (hr-...), and never a banned player.
drop policy if exists lakebound_rt_read on realtime.messages;
drop policy if exists lakebound_rt_write on realtime.messages;
create policy lakebound_rt_read on realtime.messages for select to authenticated
  using ((select realtime.topic()) like 'hr-%' and not (select public.lakebound_banned()));
create policy lakebound_rt_write on realtime.messages for insert to authenticated
  with check ((select realtime.topic()) like 'hr-%' and not (select public.lakebound_banned()));
