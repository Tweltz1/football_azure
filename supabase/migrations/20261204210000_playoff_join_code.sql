-- Short join code for playoff leagues (hood-league.com/playoffs/join/CODE).
alter table public.playoff_leagues add column if not exists join_code text;
update public.playoff_leagues set join_code = data->>'joinCode' where join_code is null and data ? 'joinCode';
create unique index if not exists playoff_leagues_join_code_idx on public.playoff_leagues (join_code) where join_code is not null;
