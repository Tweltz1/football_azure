-- Curbsy pickup pin (2026-12-11): the exact pickup spot (curb, end of the driveway, or a public meeting place),
-- kept apart from the rounded lat/lng used for distances. The API only hands it out as directions to whoever is on
-- the way while their trip is open; nobody else ever gets it. place_name is set for "Meet somewhere public".
alter table public.junk_items add column if not exists pin_lat double precision;
alter table public.junk_items add column if not exists pin_lng double precision;
alter table public.junk_items add column if not exists place_name text not null default '';
