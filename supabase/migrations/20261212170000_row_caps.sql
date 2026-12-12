-- Caps on rows that apps write straight to the database (ToteTrack, Shop Stride), so one account or a script
-- with a valid sign-in can't fill the free plan's 500 MB. The edge-function apps have their own limits in code.
-- Each block only runs if that app's tables exist (they are made by the apps' own setup scripts).

create or replace function public.row_cap_fail(msg text) returns void
language plpgsql as $$ begin raise exception using errcode = 'P0001', message = msg; end $$;
revoke all on function public.row_cap_fail(text) from public, anon, authenticated;

-- ToteTrack: totes, photos (stored as text in the database), lists.
create or replace function public.totetrack_caps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'totetrack_totes' then
    if pg_column_size(new.data) > 20000 then perform public.row_cap_fail('That tote has too much in it to save.'); end if;
    -- An upsert of a tote that already exists fires this as an INSERT too, so it is not a new row.
    if tg_op = 'INSERT' and not exists (select 1 from public.totetrack_totes where user_id = new.user_id and id = new.id)
       and (select count(*) from public.totetrack_totes where user_id = new.user_id) >= 3000 then
      perform public.row_cap_fail('That is the most totes one account can sync (3,000).');
    end if;
  elsif tg_table_name = 'totetrack_photos' then
    if octet_length(coalesce(new.data, '')) > 1000000 then perform public.row_cap_fail('That photo is too big to sync.'); end if;
    if tg_op = 'INSERT' and not exists (select 1 from public.totetrack_photos where user_id = new.user_id and name = new.name)
       and (select count(*) from public.totetrack_photos where user_id = new.user_id) >= 1500 then
      perform public.row_cap_fail('That is the most photos one account can sync (1,500).');
    end if;
  elsif tg_table_name = 'totetrack_lists' then
    if pg_column_size(new.data) > 300000 then perform public.row_cap_fail('That list is too big to sync.'); end if;
  end if;
  return new;
end $$;
revoke all on function public.totetrack_caps() from public, anon, authenticated;

-- Shop Stride: saved recipes, shared recipes, reports, family list items.
create or replace function public.grocery_caps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'grocery_saved_recipes' then
    if pg_column_size(new.data) > 2000000 then perform public.row_cap_fail('That is too many saved recipes to sync.'); end if;
  elsif tg_table_name = 'grocery_community_recipes' then
    if (select count(*) from public.grocery_community_recipes where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
      perform public.row_cap_fail('You shared a lot of recipes today. Try again tomorrow.');
    end if;
  elsif tg_table_name = 'grocery_recipe_reports' then
    if (select count(*) from public.grocery_recipe_reports where user_id = new.user_id and created_at > now() - interval '1 day') >= 30 then
      perform public.row_cap_fail('That is a lot of reports today. We will look at the ones you sent.');
    end if;
  elsif tg_table_name = 'grocery_family_items' then
    if pg_column_size(new.data) > 10000 then perform public.row_cap_fail('That item is too big to sync.'); end if;
    if tg_op = 'INSERT' and not exists (select 1 from public.grocery_family_items where list_id = new.list_id and id = new.id)
       and (select count(*) from public.grocery_family_items where list_id = new.list_id) >= 2000 then
      perform public.row_cap_fail('That family list is full (2,000 items). Clear checked items first.');
    end if;
  end if;
  return new;
end $$;
revoke all on function public.grocery_caps() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['totetrack_totes', 'totetrack_photos', 'totetrack_lists'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists %I on public.%I', t || '_caps', t);
      execute format('create trigger %I before insert or update on public.%I for each row execute function public.totetrack_caps()', t || '_caps', t);
    end if;
  end loop;
  foreach t in array array['grocery_saved_recipes', 'grocery_family_items'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists %I on public.%I', t || '_caps', t);
      execute format('create trigger %I before insert or update on public.%I for each row execute function public.grocery_caps()', t || '_caps', t);
    end if;
  end loop;
  -- New rows only for these two (counts per day).
  foreach t in array array['grocery_community_recipes', 'grocery_recipe_reports'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists %I on public.%I', t || '_caps', t);
      execute format('create trigger %I before insert on public.%I for each row execute function public.grocery_caps()', t || '_caps', t);
    end if;
  end loop;
end $$;

-- Shared recipe photos: at most 20 uploads per person per day (bucket already limits each to 3 MB JPEG).
-- Same policy the Shop Stride setup script makes, plus the daily count.
do $$
begin
  if exists (select 1 from storage.buckets where id = 'grocery-recipe-photos') and to_regprocedure('public.grocery_can_share()') is not null then
    drop policy if exists "grocery recipe photo add" on storage.objects;
    create policy "grocery recipe photo add" on storage.objects
      for insert to authenticated
      with check (bucket_id = 'grocery-recipe-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
        and (select public.grocery_can_share())
        and (select count(*) from storage.objects o where o.bucket_id = 'grocery-recipe-photos'
               and o.owner = (select auth.uid()) and o.created_at > now() - interval '1 day') < 20);
  end if;
end $$;

-- api_rate_hits is now also used for league passwords, new leagues and chat-bar misses; keep the cleanup cheap.
create index if not exists api_rate_hits_at on public.api_rate_hits (at);
