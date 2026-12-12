-- One round trip for a database-backed request limit: counts recent hits for the key and records this one
-- only if it is under the limit. Used by the api function for chat messages and report buttons, where the
-- in-memory counts (api/rateLimit.ts) are split across many running copies under load.
create or replace function public.api_rate_take(p_key text, p_seconds int, p_max int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext(p_key));
  select count(*) into n from public.api_rate_hits where key = p_key and at > now() - make_interval(secs => p_seconds);
  if n >= p_max then return false; end if;
  insert into public.api_rate_hits (key) values (p_key);
  return true;
end $$;
revoke all on function public.api_rate_take(text, int, int) from public, anon, authenticated;
