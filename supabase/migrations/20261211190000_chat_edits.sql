-- Unsend and edit for chat (2026-12-11): Fantasy Playoff Showdown / playoff league chat, Curbsy messages and
-- Hood League draft chat. Unsend within 2 minutes, edit within 15, enforced by the API (_shared/chatEdits.ts).
-- chat_history keeps the version people saw before each edit, unsend or organizer removal, privately (service key
-- only, no policies) for 30 days, so reports and moderation still see what was really said.
create table if not exists public.chat_history (
  id bigint generated always as identity primary key,
  app text not null,
  room text not null,
  message_id text not null,
  user_id uuid not null,
  kind text not null check (kind in ('edited', 'unsent', 'removed')),
  original jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists chat_history_message_idx on public.chat_history (app, message_id);
create index if not exists chat_history_user_idx on public.chat_history (user_id);
create index if not exists chat_history_created_idx on public.chat_history (created_at);
alter table public.chat_history enable row level security;
revoke all on public.chat_history from anon, authenticated;

alter table public.junk_messages add column if not exists edited_at timestamptz;
alter table public.junk_messages add column if not exists unsent_at timestamptz;

-- Daily: originals older than 30 days are deleted.
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    create extension if not exists pg_cron;
  end if;
  perform cron.unschedule('chat-history-30-days') where exists (select 1 from cron.job where jobname = 'chat-history-30-days');
  perform cron.schedule('chat-history-30-days', '17 8 * * *',
    $job$delete from public.chat_history where created_at < now() - interval '30 days'$job$);
exception when others then
  raise notice 'chat-history cleanup schedule skipped: %', sqlerrm;
end $$;
