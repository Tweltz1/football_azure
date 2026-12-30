-- Curbsy: one free "first item near you" alert for people without Plus.
-- A row here means that person's one free alert was sent (for item_id). API (service role) only.
create table if not exists public.junk_free_alerts (
  user_id uuid primary key,
  item_id uuid,
  sent_at timestamptz not null default now()
);
alter table public.junk_free_alerts enable row level security;
revoke all on public.junk_free_alerts from anon, authenticated;

-- Every 5 minutes the database calls the API's junk/tick, which sends the free alerts that are due
-- (listings just past Plus members' 30-minute early look). Each person's is sent once, so extra calls do nothing.
create extension if not exists pg_net;
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    create extension if not exists pg_cron;
  end if;
  perform cron.unschedule('junk-tick') where exists (select 1 from cron.job where jobname = 'junk-tick');
  perform cron.schedule('junk-tick', '*/5 * * * *',
    $job$select net.http_post(url := 'https://nkwedlskhnojseeroezm.supabase.co/functions/v1/api/junk/tick',
      headers := '{"Content-Type": "application/json"}'::jsonb, body := '{}'::jsonb)$job$);
exception when others then
  raise notice 'junk-tick schedule skipped: %', sqlerrm;
end $$;
