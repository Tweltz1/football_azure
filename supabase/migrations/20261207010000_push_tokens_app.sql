-- Phone alerts now come from two iPhone apps: Hood League ('league') and Weltzcraft Playoffs ('playoffs').
-- Each token belongs to one app, and Apple only takes a token with its own app's topic.
alter table public.league_push_tokens add column if not exists app text not null default 'league';
create index if not exists league_push_tokens_user_app on public.league_push_tokens (user_id, app);
