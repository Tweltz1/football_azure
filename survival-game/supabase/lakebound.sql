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
