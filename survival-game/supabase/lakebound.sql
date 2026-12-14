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
