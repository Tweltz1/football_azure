"""Sets up ToteTrack's cloud backup in the Hood League Supabase project. Safe to re-run.

- Creates the totetrack_totes, totetrack_photos and totetrack_lists tables. Each user reads and writes their own rows,
  plus the rows of the household they joined (household sharing: everyone in a household sees the same totes).
- Adds totetrack://auth to the sign-in return addresses (for Google sign-in).
- Adds the app's bundle ID to the Apple sign-in client IDs.
Only ever adds to existing settings. Never prints the access token."""
import json
import os
import urllib.request

TOKEN = os.environ["SUPABASE_ACCESS_TOKEN"]
REF = os.environ["SUPABASE_PROJECT_ID"]
API = f"https://api.supabase.com/v1/projects/{REF}"
REDIRECT = "totetrack://auth"
BUNDLE_ID = "com.tweltz1.totetrack"

SQL = """
-- Household sharing: a member's phone syncs the owner's totes instead of its own. One household per person.
create table if not exists public.totetrack_household (
  member_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  check (member_id <> owner_id)
);
create index if not exists totetrack_household_owner on public.totetrack_household (owner_id);
alter table public.totetrack_household enable row level security;
revoke all on public.totetrack_household from anon, authenticated;
create table if not exists public.totetrack_invites (
  code text primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);
alter table public.totetrack_invites enable row level security;
revoke all on public.totetrack_invites from anon, authenticated;

-- True when the signed-in person may use rows stored under `space`: their own, or their household owner's.
create or replace function public.totetrack_can_use(space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select space = auth.uid()
    or exists (select 1 from public.totetrack_household h where h.member_id = auth.uid() and h.owner_id = space);
$$;
revoke all on function public.totetrack_can_use(uuid) from public, anon;
grant execute on function public.totetrack_can_use(uuid) to authenticated;

create table if not exists public.totetrack_totes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  data jsonb,
  photo text,
  deleted boolean not null default false,
  updated_at bigint not null,
  primary key (user_id, id)
);
alter table public.totetrack_totes enable row level security;
drop policy if exists "totetrack own totes" on public.totetrack_totes;
create policy "totetrack own totes" on public.totetrack_totes
  for all to authenticated
  using ((select public.totetrack_can_use(user_id)))
  with check ((select public.totetrack_can_use(user_id)));
grant select, insert, update, delete on public.totetrack_totes to authenticated;

create table if not exists public.totetrack_photos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  data text,
  updated_at bigint not null,
  primary key (user_id, name)
);
alter table public.totetrack_photos enable row level security;
drop policy if exists "totetrack own photos" on public.totetrack_photos;
create policy "totetrack own photos" on public.totetrack_photos
  for all to authenticated
  using ((select public.totetrack_can_use(user_id)))
  with check ((select public.totetrack_can_use(user_id)));
grant select, insert, update, delete on public.totetrack_photos to authenticated;

create table if not exists public.totetrack_lists (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade primary key,
  data jsonb,
  updated_at bigint not null
);
alter table public.totetrack_lists enable row level security;
drop policy if exists "totetrack own lists" on public.totetrack_lists;
create policy "totetrack own lists" on public.totetrack_lists
  for all to authenticated
  using ((select public.totetrack_can_use(user_id)))
  with check ((select public.totetrack_can_use(user_id)));
grant select, insert, update, delete on public.totetrack_lists to authenticated;
"""


def call(method, path, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(
        API + path,
        data=data,
        method=method,
        headers={"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json", "User-Agent": "totetrack-setup"},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            body = res.read()
            return json.loads(body) if body else None
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Supabase {method} {path} returned {e.code}: {e.read().decode('utf-8', 'replace')[:300]}") from None


call("POST", "/database/query", {"query": SQL})
print("totetrack_totes, totetrack_photos and totetrack_lists tables: ready")

auth = call("GET", "/config/auth")
patch = {}

allow = [u.strip() for u in (auth.get("uri_allow_list") or "").split(",") if u.strip()]
if REDIRECT not in allow:
    patch["uri_allow_list"] = ",".join(allow + [REDIRECT])

client_ids = [c.strip() for c in (auth.get("external_apple_client_id") or "").split(",") if c.strip()]
if BUNDLE_ID not in client_ids:
    patch["external_apple_client_id"] = ",".join(client_ids + [BUNDLE_ID])
if not auth.get("external_apple_enabled"):
    patch["external_apple_enabled"] = True

if not auth.get("external_google_enabled"):
    print("::warning::Google sign-in is not enabled in this Supabase project")

if patch:
    call("PATCH", "/config/auth", patch)
    print("Auth settings updated: " + ", ".join(sorted(patch)))
else:
    print("Auth settings: already set")

# In-app account deletion (App Store guideline 5.1.1(v)). The sign-in is shared with Hood League, so
# the sign-in itself is only deleted when no other app's table still has rows for this person.
ACCOUNT_SQL = """
create or replace function public.totetrack_delete_account() returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r record;
  shared boolean := false;
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;
  delete from public.totetrack_totes where user_id = uid;
  if to_regclass('public.totetrack_household') is not null then
    -- Leaves the household this person joined; people who joined theirs go back to their own totes.
    execute 'delete from public.totetrack_household where member_id = $1 or owner_id = $1' using uid;
    execute 'delete from public.totetrack_invites where owner_id = $1' using uid;
  end if;
  if to_regclass('public.totetrack_pro') is not null then
    execute 'delete from public.totetrack_pro where user_id = $1' using uid;
    execute 'delete from public.totetrack_household_joins where owner_id = $1 or member_id = $1' using uid;
  end if;
  if to_regclass('public.totetrack_keep') is not null then
    execute 'delete from public.totetrack_keep where user_id = $1' using uid;
  end if;
  if to_regclass('public.totetrack_photos') is not null then
    execute 'delete from public.totetrack_photos where user_id = $1' using uid;
  end if;
  if to_regclass('public.totetrack_lists') is not null then
    execute 'delete from public.totetrack_lists where user_id = $1' using uid;
  end if;
  for r in
    select c.conrelid::regclass as tbl, a.attname as col
    from pg_constraint c
    join pg_class k on k.oid = c.conrelid
    join pg_namespace n on n.oid = k.relnamespace
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f'
      and c.confrelid = 'auth.users'::regclass
      and n.nspname not in ('auth', 'storage')
      and k.relname not like 'totetrack\\_%'
  loop
    execute format('select exists (select 1 from %s where %I = $1)', r.tbl, r.col) into shared using uid;
    exit when shared;
  end loop;
  if shared then
    return 'data';
  end if;
  delete from auth.users where id = uid;
  return 'account';
end;
$$;
revoke all on function public.totetrack_delete_account() from public, anon;
grant execute on function public.totetrack_delete_account() to authenticated;
"""

call("POST", "/database/query", {"query": ACCOUNT_SQL})
print("totetrack_delete_account function: ready")

# Household sharing (Pro): the owner makes a 6-letter invite code, up to 3 family members join with it, and their
# phones then sync the owner's totes. Members can leave; the owner can remove anyone.
HOUSEHOLD_SQL = """
-- ToteTrack Pro as the server knows it: the phone sends its Apple-signed subscription to the API
-- (supabase/functions/_shared/totetrackPro.ts on the Hood League branch), and App Store notices move the end date.
-- One Apple subscription belongs to one ToteTrack account. Only the API (service role) reads or writes it.
create table if not exists public.totetrack_pro (
  original_transaction_id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  expires_at timestamptz not null,
  environment text not null default 'Production',
  updated_at timestamptz not null default now()
);
create index if not exists totetrack_pro_user on public.totetrack_pro (user_id);
alter table public.totetrack_pro enable row level security;
revoke all on public.totetrack_pro from anon, authenticated;

-- Everyone who has joined each household, kept 60 days, so an owner can't keep swapping new people in.
create table if not exists public.totetrack_household_joins (
  owner_id uuid not null references auth.users (id) on delete cascade,
  member_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists totetrack_household_joins_owner on public.totetrack_household_joins (owner_id, at desc);
alter table public.totetrack_household_joins enable row level security;
revoke all on public.totetrack_household_joins from anon, authenticated;

-- True while this person's ToteTrack Pro is active. 3 days of grace covers a renewal Apple hasn't told us about yet.
create or replace function public.totetrack_pro_active(person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.totetrack_pro p where p.user_id = person and p.expires_at > now() - interval '3 days');
$$;
revoke all on function public.totetrack_pro_active(uuid) from public, anon, authenticated;

-- Households set up before the server knew about Pro (2026-12-19) keep working until their owner's phone
-- reports Pro for the first time (the updated app does it on open); from then on the real end date counts.
create or replace function public.totetrack_household_covered(person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.totetrack_pro_active(person)
    or (not exists (select 1 from public.totetrack_pro p where p.user_id = person)
        and exists (select 1 from public.totetrack_household h where h.owner_id = person and h.joined_at < '2026-12-19 18:00:00+00'));
$$;
revoke all on function public.totetrack_household_covered(uuid) from public, anon, authenticated;

create or replace function public.totetrack_household_info() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  own uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select owner_id into own from public.totetrack_household where member_id = uid;
  if own is null and not exists (select 1 from public.totetrack_household where owner_id = uid) then
    return jsonb_build_object('space', uid, 'role', 'solo', 'members', '[]'::jsonb);
  end if;
  own := coalesce(own, uid);
  return jsonb_build_object(
    'space', own,
    'role', case when own = uid then 'owner' else 'member' end,
    -- Members are covered by the owner's Pro only while it is active.
    'ownerPro', public.totetrack_household_covered(own),
    'members', (
      select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'owner', u.id = own, 'me', u.id = uid) order by u.id <> own, u.email), '[]'::jsonb)
      from auth.users u
      where u.id = own or u.id in (select member_id from public.totetrack_household where owner_id = own)
    )
  );
end;
$$;

create or replace function public.totetrack_household_invite() returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  c text;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from public.totetrack_household where member_id = uid) then
    raise exception 'You are in someone else''s household. Leave it first to start your own.';
  end if;
  if not public.totetrack_household_covered(uid) then
    raise exception 'Sharing totes is part of ToteTrack Pro. If you have Pro, update ToteTrack, open it once and try again.';
  end if;
  delete from public.totetrack_invites where owner_id = uid or expires_at < now();
  -- No 0/O or 1/I, so a code read aloud is typed right.
  -- Cryptographic random characters (gen_random_uuid bytes; 256 is a multiple of 32, so all are equally likely).
  -- Still 6 long while ToteTrack 1.0 (6-letter box, build 86) is the App Store version; the next version takes 8.
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(decode(replace(gen_random_uuid()::text, '-', ''), 'hex'), i) % 32), 1), '')
    into c from generate_series(0, 5) i;
  insert into public.totetrack_invites (code, owner_id, expires_at) values (c, uid, now() + interval '7 days');
  return c;
end;
$$;

create or replace function public.totetrack_household_join(invite text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  own uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select owner_id into own from public.totetrack_invites where code = upper(trim(invite)) and expires_at > now();
  if own is null then raise exception 'That code isn''t valid. Codes work for 7 days; ask for a new one.'; end if;
  if own = uid then raise exception 'That''s your own household code. Share it with family to let them join.'; end if;
  if exists (select 1 from public.totetrack_household where owner_id = uid) then
    raise exception 'People already share your totes. Remove them first to join another household.';
  end if;
  if (select count(*) from public.totetrack_household where owner_id = own) >= 3 then
    raise exception 'That household is full (4 people).';
  end if;
  insert into public.totetrack_household (member_id, owner_id) values (uid, own)
    on conflict (member_id) do update set owner_id = excluded.owner_id, joined_at = now();
  return public.totetrack_household_info();
end;
$$;

-- Wrong codes typed by each person, so nobody can try code after code (10 an hour, 30 a day).
create table if not exists public.totetrack_join_misses (
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists totetrack_join_misses_user on public.totetrack_join_misses (user_id, at desc);
alter table public.totetrack_join_misses enable row level security;
revoke all on public.totetrack_join_misses from anon, authenticated;

-- Join with a code. Problems come back as {ok:false, error} instead of an error (an error would undo the miss being
-- counted). After 10 misses in an hour (30 in a day) every try is turned down for a while.
create or replace function public.totetrack_household_join_v2(invite text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  own uuid;
  c text := upper(regexp_replace(coalesce(invite, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if (select count(*) from public.totetrack_join_misses where user_id = uid and at > now() - interval '1 hour') >= 10
     or (select count(*) from public.totetrack_join_misses where user_id = uid and at > now() - interval '1 day') >= 30 then
    return jsonb_build_object('ok', false, 'error', 'Too many wrong codes. Wait an hour and try again.');
  end if;
  select owner_id into own from public.totetrack_invites where code = c and expires_at > now();
  if own is null then
    insert into public.totetrack_join_misses (user_id) values (uid);
    delete from public.totetrack_join_misses where at < now() - interval '2 days';
    return jsonb_build_object('ok', false, 'error', 'That code isn''t valid. Codes work for 7 days; ask for a new one.');
  end if;
  if own = uid then return jsonb_build_object('ok', false, 'error', 'That''s your own household code. Share it with family to let them join.'); end if;
  if exists (select 1 from public.totetrack_household where owner_id = uid) then
    return jsonb_build_object('ok', false, 'error', 'People already share your totes. Remove them first to join another household.');
  end if;
  if not public.totetrack_household_covered(own) then
    return jsonb_build_object('ok', false, 'error', 'That household''s ToteTrack Pro has ended, so nobody new can join. Ask them to renew Pro.');
  end if;
  -- The owner plus 3 others (Tyler, 2026-12-19; it was 6). Bigger households from before keep their people.
  if (select count(*) from public.totetrack_household where owner_id = own) >= 3 then
    return jsonb_build_object('ok', false, 'error', 'That household is full (4 people).');
  end if;
  -- At most 6 different people may join one household in 30 days (someone rejoining doesn't count again).
  if not exists (select 1 from public.totetrack_household_joins where owner_id = own and member_id = uid and at > now() - interval '30 days')
     and (select count(distinct member_id) from public.totetrack_household_joins where owner_id = own and at > now() - interval '30 days') >= 6 then
    return jsonb_build_object('ok', false, 'error', 'That household has added a lot of new people this month. Try again in a few weeks.');
  end if;
  insert into public.totetrack_household (member_id, owner_id) values (uid, own)
    on conflict (member_id) do update set owner_id = excluded.owner_id, joined_at = now();
  insert into public.totetrack_household_joins (owner_id, member_id) values (own, uid);
  delete from public.totetrack_household_joins where at < now() - interval '60 days';
  return jsonb_build_object('ok', true, 'info', public.totetrack_household_info());
end;
$$;

create or replace function public.totetrack_household_leave(member uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if member is null or member = uid then
    delete from public.totetrack_household where member_id = uid;
  else
    -- Only the owner can remove someone.
    delete from public.totetrack_household where member_id = member and owner_id = uid;
  end if;
  return public.totetrack_household_info();
end;
$$;

revoke all on function public.totetrack_household_info() from public, anon;
revoke all on function public.totetrack_household_invite() from public, anon;
revoke all on function public.totetrack_household_join(text) from public, anon;
revoke all on function public.totetrack_household_leave(uuid) from public, anon;
grant execute on function public.totetrack_household_info() to authenticated;
grant execute on function public.totetrack_household_invite() to authenticated;
-- The old join has no limit on wrong codes. ToteTrack 1.0.1 (live 2026-12-05) uses join_v2, so the old one is switched off.
revoke all on function public.totetrack_household_join(text) from authenticated;
revoke all on function public.totetrack_household_join_v2(text) from public, anon;
grant execute on function public.totetrack_household_join_v2(text) to authenticated;
grant execute on function public.totetrack_household_leave(uuid) to authenticated;
"""
call("POST", "/database/query", {"query": HOUSEHOLD_SQL})
print("household sharing functions: ready")

# After Pro ends (Tyler, 2026-12-19): over the free limit, 5 totes stay fully usable and the rest show only their
# name. The account owner picks those 5 once; the pick can't be changed until Pro is bought again (a pick made
# before the latest Pro ended no longer counts). The app does the hiding; this only stores the pick and says
# whether the account ever had Pro (accounts that never had Pro aren't locked: they keep their older free totes).
KEEP_SQL = """
create table if not exists public.totetrack_keep (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tote_ids text[] not null,
  chosen_at timestamptz not null default now()
);
alter table public.totetrack_keep enable row level security;
revoke all on public.totetrack_keep from anon, authenticated;

create or replace function public.totetrack_keep_info() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  own uuid;
  last_end timestamptz;
  pick public.totetrack_keep;
  active boolean;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select owner_id into own from public.totetrack_household where member_id = uid;
  own := coalesce(own, uid);
  select max(expires_at) into last_end from public.totetrack_pro where user_id = own;
  active := public.totetrack_pro_active(own);
  select * into pick from public.totetrack_keep where user_id = own and chosen_at > coalesce(last_end, '-infinity'::timestamptz);
  return jsonb_build_object(
    'hadPro', last_end is not null,
    'proActive', active,
    'keep', case when pick.user_id is null then null else to_jsonb(pick.tote_ids) end,
    'canPick', own = uid and last_end is not null and not active and pick.user_id is null
  );
end;
$$;

create or replace function public.totetrack_keep_choose(ids text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  info jsonb;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from public.totetrack_household where member_id = uid) then
    raise exception 'The household owner chooses which totes stay open.';
  end if;
  info := public.totetrack_keep_info();
  if not (info->>'canPick')::boolean then
    raise exception 'Your 5 totes are already chosen. Get ToteTrack Pro again to open every tote.';
  end if;
  if coalesce(array_length(ids, 1), 0) = 0 or array_length(ids, 1) > 5 or (select count(distinct x) from unnest(ids) x) <> array_length(ids, 1) then
    raise exception 'Choose up to 5 different totes.';
  end if;
  insert into public.totetrack_keep (user_id, tote_ids, chosen_at) values (uid, ids, now())
    on conflict (user_id) do update set tote_ids = excluded.tote_ids, chosen_at = now();
  return public.totetrack_keep_info();
end;
$$;

revoke all on function public.totetrack_keep_info() from public, anon;
revoke all on function public.totetrack_keep_choose(text[]) from public, anon;
grant execute on function public.totetrack_keep_info() to authenticated;
grant execute on function public.totetrack_keep_choose(text[]) to authenticated;
"""
call("POST", "/database/query", {"query": KEEP_SQL})
print("kept totes functions: ready")
