-- Fantasy Playoff Showdown draft room: who checked in during the 30 minutes before the draft.
-- Kept out of the league row so check-ins every few seconds don't churn saves and backups. API (service role) only.
create table if not exists public.playoff_lobby (
  league_id text not null,
  team_id text not null,
  seen_at timestamptz not null default now(),
  primary key (league_id, team_id)
);
alter table public.playoff_lobby enable row level security;

-- The draft now starts on its own at the set time: run playoff/tick every minute instead of every 5.
do $$
begin
  perform cron.unschedule('playoff-tick') where exists (select 1 from cron.job where jobname = 'playoff-tick');
  perform cron.schedule('playoff-tick', '* * * * *',
    $job$select net.http_post(url := 'https://nkwedlskhnojseeroezm.supabase.co/functions/v1/api/playoff/tick',
      headers := '{"Content-Type": "application/json"}'::jsonb, body := '{}'::jsonb)$job$);
exception when others then
  raise notice 'playoff-tick schedule skipped: %', sqlerrm;
end $$;
