-- Lovenza · Migración 1100: almacenamiento. Buckets privados: las fotos se sirven con URLs firmadas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('profile-photos', 'profile-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('chat-photos', 'chat-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Cada persona sube y borra solo dentro de su carpeta {user_id}/...
create policy "profile photos: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "profile photos: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
-- Leer (y por tanto firmar URLs): dueña, equipo o foto aprobada de un perfil visible.
create policy "profile photos: read visible" on storage.objects for select to authenticated
  using (bucket_id = 'profile-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or private.is_staff()
    or exists (select 1 from public.profile_photos ph
               where ph.storage_path = name and ph.moderation_status = 'approved'
                 and private.can_view_profile(auth.uid(), ph.user_id))));

-- Fotos de chat: carpeta {conversation_id}/{user_id}/...
create policy "chat photos: upload as member" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-photos'
    and (storage.foldername(name))[2] = auth.uid()::text
    and private.is_conversation_member(((storage.foldername(name))[1])::uuid, auth.uid()));
create policy "chat photos: read as member" on storage.objects for select to authenticated
  using (bucket_id = 'chat-photos' and (
    private.is_conversation_member(((storage.foldername(name))[1])::uuid, auth.uid()) or private.is_staff()));
