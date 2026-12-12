-- Talk Shops: a daily cap on texts to any one phone number, across every shop (lawsuit-risk check 2026-12-12).
-- Plans already cap texts per shop per month; this stops one person from being flooded by a bug or a bad actor.
create table if not exists public.repair_sms_phone_day (
  phone text not null,
  day text not null,
  sent integer not null default 0,
  primary key (phone, day)
);
alter table public.repair_sms_phone_day enable row level security;
revoke all on table public.repair_sms_phone_day from public, anon, authenticated;

create or replace function public.repair_sms_phone_take(p_phone text, p_day text, p_limit integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  -- Old days are only useful for a short while.
  delete from public.repair_sms_phone_day where day < to_char((now() - interval '3 days') at time zone 'UTC', 'YYYY-MM-DD');
  insert into public.repair_sms_phone_day as r (phone, day, sent) values (p_phone, p_day, 1)
    on conflict (phone, day) do update set sent = r.sent + 1 where r.sent < p_limit
    returning sent into n;
  return n is not null;
end;
$$;
revoke all on function public.repair_sms_phone_take(text, text, integer) from public, anon, authenticated;
grant execute on function public.repair_sms_phone_take(text, text, integer) to service_role;
