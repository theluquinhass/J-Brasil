-- Fase 2 — fotos dos frentistas no Supabase Storage.
-- Bucket público (URLs diretas e rápidas na tela de escolha); só admin envia, troca ou apaga.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('attendant-photos', 'attendant-photos', true, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Leitura via URL pública não depende de policy. Esta policy só permite ao admin listar
-- e fazer upsert (que precisa de SELECT); o público não lista os arquivos do bucket.
create policy "attendant-photos: admin lista"
  on storage.objects for select to authenticated
  using (bucket_id = 'attendant-photos' and (select private.is_admin()));

create policy "attendant-photos: admin envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'attendant-photos' and (select private.is_admin()));

create policy "attendant-photos: admin troca"
  on storage.objects for update to authenticated
  using (bucket_id = 'attendant-photos' and (select private.is_admin()))
  with check (bucket_id = 'attendant-photos' and (select private.is_admin()));

create policy "attendant-photos: admin apaga"
  on storage.objects for delete to authenticated
  using (bucket_id = 'attendant-photos' and (select private.is_admin()));
