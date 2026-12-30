-- Curbsy Founder badge (Tyler, 2026-12-12): the first 50 people to post a listing get Founder #1 to #50.
-- Numbers come from a counter, so a number is never handed out twice (even if that account is later deleted).
-- Giver badges (5 / 15 / 40 / 100 finished giveaways) need no column: the API works them out from real pickups.
alter table public.junk_members add column if not exists founder_no integer;
create unique index if not exists junk_members_founder_no_idx on public.junk_members (founder_no) where founder_no is not null;

create table if not exists public.junk_counters (name text primary key, value integer not null default 0);
alter table public.junk_counters enable row level security;
insert into public.junk_counters (name, value) values ('founder', 0) on conflict (name) do nothing;

-- Gives p_user the next Founder number (if they have none and fewer than p_slots are taken); returns their number or null.
create or replace function public.junk_claim_founder(p_user uuid, p_slots integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  mine integer;
  taken integer;
begin
  select founder_no into mine from public.junk_members where user_id = p_user;
  if mine is not null then return mine; end if;
  -- Row lock: two posts at the same moment wait for each other.
  select value into taken from public.junk_counters where name = 'founder' for update;
  if taken >= p_slots then return null; end if;
  insert into public.junk_members (user_id, founder_no) values (p_user, taken + 1)
    on conflict (user_id) do update set founder_no = taken + 1 where public.junk_members.founder_no is null and public.junk_members.banned_at is null;
  if not found then return null; end if;
  update public.junk_counters set value = taken + 1 where name = 'founder';
  return taken + 1;
end;
$$;
revoke all on function public.junk_claim_founder(uuid, integer) from public, anon, authenticated;

-- Anyone who already posted (and isn't banned) becomes a Founder, in the order of their first listing.
do $$
declare r record;
begin
  for r in
    select i.owner_id, min(i.created_at) as first_at
    from public.junk_items i
    join public.junk_members m on m.user_id = i.owner_id and m.banned_at is null
    group by i.owner_id order by first_at
  loop
    perform public.junk_claim_founder(r.owner_id, 50);
  end loop;
end $$;
