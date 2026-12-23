-- Curbsy rain alerts: free stuff left outside gets a countdown to the next rain or snow, the poster hears about it
-- a few hours before, and neighbors watching the area get one "grab it before the rain" alert.

-- Whether it's sitting outside (the poster's tick box). Null on posts from older app versions: the API guesses from the pickup note.
alter table public.junk_items add column if not exists outside boolean;

-- What the forecast says for each outdoor listing, and which alerts went out. API (service role) only.
create table if not exists public.junk_rain (
  item_id uuid primary key references public.junk_items (id) on delete cascade,
  checked_at timestamptz not null default now(),
  -- When rain or snow starts (null: dry for the next day), the local clock text for it, and 'rain' or 'snow'.
  wet_at timestamptz,
  wet_clock text not null default '',
  kind text not null default 'rain',
  owner_told_at timestamptz,
  neighbors_told_at timestamptz
);
create index if not exists junk_rain_checked_idx on public.junk_rain (checked_at);
alter table public.junk_rain enable row level security;
revoke all on public.junk_rain from anon, authenticated;

-- One neighbor rain alert per person per day.
create table if not exists public.junk_rain_told (
  user_id uuid primary key,
  told_at timestamptz not null default now()
);
alter table public.junk_rain_told enable row level security;
revoke all on public.junk_rain_told from anon, authenticated;
