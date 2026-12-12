-- Lovenza · Migración 1300 (paso 2): tiempo real para el chat y moderación de fotos de chat.

-- Supabase Realtime: emitir inserciones de mensajes y cambios de solicitudes (respetan RLS).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages;
    alter publication supabase_realtime add table public.contact_requests;
  end if;
end $$;

-- Una foto de chat solo se puede abrir cuando está aprobada (o por quien la envió, o por moderación).
drop policy if exists "chat photos: read as member" on storage.objects;
create policy "chat photos: read approved" on storage.objects for select to authenticated
  using (bucket_id = 'chat-photos' and (
    (storage.foldername(name))[2] = auth.uid()::text
    or private.is_staff()
    or exists (select 1 from public.messages m
               where m.photo_path = name and m.moderation_status = 'approved'
                 and private.is_conversation_member(m.conversation_id, auth.uid()))));

-- Moderación de fotos de chat desde administración.
create or replace function public.admin_moderate_message(p_message_id uuid, p_status public.moderation_status)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff();
begin
  update public.messages set moderation_status = p_status where id = p_message_id;
  if not found then raise exception 'message_not_found' using errcode = 'P0002'; end if;
  insert into public.moderation_events (target_type, target_id, action, moderator_id)
  values ('message', p_message_id::text, 'status:' || p_status, v_actor);
  perform private.audit('message.moderate', 'message', p_message_id::text, jsonb_build_object('status', p_status));
end $$;
revoke execute on function public.admin_moderate_message(uuid, public.moderation_status) from public, anon;
grant execute on function public.admin_moderate_message(uuid, public.moderation_status) to authenticated;
