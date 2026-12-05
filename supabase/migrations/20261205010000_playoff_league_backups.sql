-- Playoff League backups: every save of a league keeps the copy it replaced, so an organizer can roll the
-- league (draft included) back to any recent moment if something goes wrong mid-draft. Kept after a league is
-- deleted too. The newest 200 copies per league are kept.
create table if not exists public.playoff_league_backups (
  id bigserial primary key,
  league_id text not null,
  version bigint not null,
  data jsonb not null,
  saved_at timestamptz not null default now()
);
create index if not exists playoff_league_backups_league_idx on public.playoff_league_backups (league_id, id desc);

alter table public.playoff_league_backups enable row level security;
revoke all on public.playoff_league_backups from anon, authenticated;

create or replace function public.playoff_league_backup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.playoff_league_backups (league_id, version, data, saved_at)
  values (old.id, old.version, old.data, old.updated_at);
  delete from public.playoff_league_backups
  where league_id = old.id
    and id < (select min(id) from (select id from public.playoff_league_backups where league_id = old.id order by id desc limit 200) keep);
  return null;
end $$;

drop trigger if exists playoff_league_backup on public.playoff_leagues;
create trigger playoff_league_backup
  after update or delete on public.playoff_leagues
  for each row when (pg_trigger_depth() = 0)
  execute function public.playoff_league_backup();
