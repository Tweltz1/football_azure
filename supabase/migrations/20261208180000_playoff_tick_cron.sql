-- Fantasy Playoff Showdown timed alerts (draft day, 1 hour before the draft, kickoffs of your players' games):
-- every 5 minutes the database calls the API's playoff/tick, which sends only what is due, once.
create extension if not exists pg_net;
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    create extension if not exists pg_cron;
  end if;
  perform cron.unschedule('playoff-tick') where exists (select 1 from cron.job where jobname = 'playoff-tick');
  perform cron.schedule('playoff-tick', '*/5 * * * *',
    $job$select net.http_post(url := 'https://nkwedlskhnojseeroezm.supabase.co/functions/v1/api/playoff/tick',
      headers := '{"Content-Type": "application/json"}'::jsonb, body := '{}'::jsonb)$job$);
exception when others then
  raise notice 'playoff-tick schedule skipped: %', sqlerrm;
end $$;
