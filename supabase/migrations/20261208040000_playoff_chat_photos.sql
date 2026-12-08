-- Fantasy Playoff Showdown chat photos: public bucket, JPEGs up to 3 MB. Only the API uploads, after the
-- Google Cloud Vision SafeSearch check (no insert policy for users).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('playoff-chat', 'playoff-chat', true, 3145728, array['image/jpeg'])
on conflict (id) do nothing;
