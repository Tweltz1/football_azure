-- Curbsy "It's covered now": when the poster covered something left outside, so neighbors know rain won't ruin it.
-- Null: not covered (or never said). The rain alerts skip covered listings.
alter table public.junk_items add column if not exists covered_at timestamptz;
