-- ============================================================
-- Storage: one public-read bucket for catalogue images.
-- Object path convention: {store_id}/{uuid}.{ext}
-- Only the store's owner may write under their store folder.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog', 'catalog', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "catalog: public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'catalog');

create policy "catalog: owner insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'catalog'
    and public.owns_store(((storage.foldername(name))[1])::uuid)
  );

create policy "catalog: owner update" on storage.objects
  for update to authenticated
  using (bucket_id = 'catalog' and public.owns_store(((storage.foldername(name))[1])::uuid));

create policy "catalog: owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'catalog' and public.owns_store(((storage.foldername(name))[1])::uuid));
