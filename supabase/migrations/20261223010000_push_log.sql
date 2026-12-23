-- What Apple said for each phone alert (Hood League + Fantasy Playoff Showdown), so a missed alert can be checked.
-- Server only (no policies); rows older than 30 days are removed daily.
create table if not exists public.push_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  app text not null,
  user_ids uuid[] not null default '{}',
  title text not null default '',
  phones int not null default 0,
  accepted int not null default 0,
  results jsonb not null default '[]'
);
create index if not exists push_log_at on public.push_log (at desc);
create index if not exists push_log_users on public.push_log using gin (user_ids);
alter table public.push_log enable row level security;
do $$
begin
  perform cron.unschedule('push-log-trim') where exists (select 1 from cron.job where jobname = 'push-log-trim');
  perform cron.schedule('push-log-trim', '17 9 * * *', $job$delete from public.push_log where at < now() - interval '30 days'$job$);
exception when others then
  raise notice 'push-log-trim schedule skipped: %', sqlerrm;
end $$;

-- The playoff tick sometimes takes over 5 seconds (ESPN bowl scores); give the call 50 seconds so it is never cut short.
do $$
begin
  perform cron.unschedule('playoff-tick') where exists (select 1 from cron.job where jobname = 'playoff-tick');
  perform cron.schedule('playoff-tick', '* * * * *',
    $job$select net.http_post(url := 'https://nkwedlskhnojseeroezm.supabase.co/functions/v1/api/playoff/tick',
      headers := '{"Content-Type": "application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 50000)$job$);
exception when others then
  raise notice 'playoff-tick schedule skipped: %', sqlerrm;
end $$;
