-- Curbsy "Hold it for me": someone who can't leave right away holds the item for a while before heading over
-- (junkClaims.ts holdClaim). Null = leaving now.
alter table public.junk_claims add column if not exists hold_until timestamptz;
