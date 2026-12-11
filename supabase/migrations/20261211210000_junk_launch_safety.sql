-- Curbsy launch safety (2026-12-11):
-- * terms_version: which Terms someone agreed to, so a change people must accept (version 2: pickups are at your own
--   risk) asks once more. Agreements made before this are version 1.
-- * about_id: "Report this person" in a chat says who it's about (item_id is the conversation's listing), so the daily
--   review can read the conversation and act.
alter table public.junk_members add column if not exists terms_version integer not null default 1;
alter table public.junk_feedback add column if not exists about_id uuid;
create index if not exists junk_feedback_about_idx on public.junk_feedback (about_id) where about_id is not null;
-- Reports per person per day (the report limit) and reporters of a listing (unique (item_id, reporter_id) covers that).
create index if not exists junk_reports_reporter_idx on public.junk_reports (reporter_id, created_at);
