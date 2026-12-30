-- Play counts for Burpaloo Run, Burpaloo Splat and Midnight Again: totals per game and day, nothing else.
-- There is no row per player or per phone, on purpose, and there must never be one. See burple/shared/count.js.
-- what: players, new, seconds, rounds, or reached:N (N = place, street or chime reached for the first time).
create table if not exists public.game_plays (
  game text not null,
  day date not null,
  what text not null,
  n bigint not null default 0,
  primary key (game, day, what)
);
alter table public.game_plays enable row level security;
revoke all on public.game_plays from anon, authenticated;

create or replace function public.game_plays_add(p_game text, p_day date, p_add jsonb)
returns void language sql set search_path = '' as $$
  insert into public.game_plays as g (game, day, what, n)
  select p_game, p_day, a.key, a.value::bigint from jsonb_each_text(p_add) a order by a.key
  on conflict (game, day, what) do update set n = g.n + excluded.n;
$$;
revoke all on function public.game_plays_add(text, date, jsonb) from public, anon, authenticated;
grant execute on function public.game_plays_add(text, date, jsonb) to service_role;
grant select, insert, update on public.game_plays to service_role;
