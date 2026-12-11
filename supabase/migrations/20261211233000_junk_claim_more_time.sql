-- Curbsy "Ask for more time" (2026-12-11): people can hold an item for up to 30 minutes on their own; longer needs
-- the poster's OK. ask_min/asked_at = a request waiting for a yes or no; extra_min = extra minutes the poster agreed to.
alter table public.junk_claims add column if not exists extra_min integer not null default 0;
alter table public.junk_claims add column if not exists ask_min integer;
alter table public.junk_claims add column if not exists asked_at timestamptz;
