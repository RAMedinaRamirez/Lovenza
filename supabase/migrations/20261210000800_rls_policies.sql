-- Lovenza · Migración 0800: Row Level Security.
-- RLS activado en TODAS las tablas. Lo que no está permitido explícitamente está prohibido.
-- Las escrituras sensibles (estado de perfiles, ubicación, disponibilidad, solicitudes, créditos)
-- solo se hacen mediante funciones RPC que validan las reglas en el servidor.

do $$
declare t text;
begin
  foreach t in array array[
    'countries','cities','app_settings','interests','profiles','profile_private','user_roles',
    'user_verifications','identity_verifications','profile_photos','profile_interests',
    'locations_private','availability','location_shares','rate_limits','blocks','favorites',
    'contact_requests','conversations','conversation_members','messages','reports','notifications',
    'push_tokens','referral_codes','referrals','credit_wallets','credit_transactions','profile_boosts',
    'payments','moderation_events','admin_audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- catálogo público
create policy countries_read on public.countries for select using (true);
create policy countries_admin on public.countries for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy cities_read on public.cities for select using (enabled or private.is_admin());
create policy cities_admin on public.cities for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy interests_read on public.interests for select using (true);
create policy interests_admin on public.interests for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy app_settings_read on public.app_settings for select using (is_public or private.is_admin());

-- ---------------------------------------------------------------- perfiles
create policy profiles_read on public.profiles for select
  using (private.can_view_profile(auth.uid(), id));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy profile_private_own on public.profile_private for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
create policy profile_private_update_own on public.profile_private for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy user_roles_read on public.user_roles for select to authenticated
  using (user_id = auth.uid() or private.is_admin());

create policy user_verifications_read on public.user_verifications for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
create policy identity_verifications_read on public.identity_verifications for select to authenticated
  using (user_id = auth.uid() or private.is_staff());

create policy photos_read on public.profile_photos for select
  using (user_id = auth.uid() or private.is_staff()
         or (moderation_status = 'approved' and private.can_view_profile(auth.uid(), user_id)));
create policy photos_insert_own on public.profile_photos for insert to authenticated
  with check (user_id = auth.uid());
create policy photos_update_own on public.profile_photos for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy photos_delete_own on public.profile_photos for delete to authenticated
  using (user_id = auth.uid());

create policy profile_interests_read on public.profile_interests for select
  using (private.can_view_profile(auth.uid(), user_id));
create policy profile_interests_insert_own on public.profile_interests for insert to authenticated
  with check (user_id = auth.uid());
create policy profile_interests_delete_own on public.profile_interests for delete to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------- ubicación
-- locations_private: cada persona ve solo su propia fila. Nadie más, ni siquiera moderación.
-- No hay políticas de escritura: se escribe exclusivamente con update_my_location().
create policy locations_private_own on public.locations_private for select to authenticated
  using (user_id = auth.uid());

-- availability: solo la propia persona y el equipo. El público la consume vía RPC de búsqueda.
create policy availability_own on public.availability for select to authenticated
  using (user_id = auth.uid() or private.is_staff());

create policy location_shares_read on public.location_shares for select to authenticated
  using (owner_id = auth.uid() or viewer_id = auth.uid());

-- rate_limits: sin políticas (solo funciones internas).

-- ---------------------------------------------------------------- social
create policy blocks_own on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_delete_own on public.blocks for delete to authenticated using (blocker_id = auth.uid());

create policy favorites_own on public.favorites for select to authenticated using (user_id = auth.uid());
create policy favorites_insert_own on public.favorites for insert to authenticated
  with check (user_id = auth.uid() and private.can_view_profile(auth.uid(), target_id));
create policy favorites_delete_own on public.favorites for delete to authenticated using (user_id = auth.uid());

create policy contact_requests_read on public.contact_requests for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid() or private.is_staff());

create policy conversations_read on public.conversations for select to authenticated
  using (private.is_conversation_member(id, auth.uid()) or private.is_staff());
create policy conversation_members_read on public.conversation_members for select to authenticated
  using (private.is_conversation_member(conversation_id, auth.uid()) or private.is_staff());

create policy messages_read on public.messages for select to authenticated
  using (
    (private.is_conversation_member(conversation_id, auth.uid())
       and (moderation_status <> 'rejected' or sender_id = auth.uid()))
    or private.is_staff()
  );
create policy messages_insert on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and private.is_conversation_member(conversation_id, auth.uid())
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.closed_at is null)
  );

create policy reports_insert_own on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open' and resolved_by is null);
create policy reports_read on public.reports for select to authenticated
  using (reporter_id = auth.uid() or private.is_staff());

create policy notifications_own on public.notifications for select to authenticated using (user_id = auth.uid());

create policy push_tokens_own on public.push_tokens for select to authenticated using (user_id = auth.uid());
create policy push_tokens_insert_own on public.push_tokens for insert to authenticated with check (user_id = auth.uid());
create policy push_tokens_delete_own on public.push_tokens for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------- créditos y pagos (solo lectura)
create policy referral_codes_own on public.referral_codes for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
create policy referrals_read on public.referrals for select to authenticated
  using (referrer_id = auth.uid() or referred_id = auth.uid() or private.is_staff());
create policy credit_wallets_read on public.credit_wallets for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
create policy credit_transactions_read on public.credit_transactions for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
create policy profile_boosts_read on public.profile_boosts for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
create policy payments_read on public.payments for select to authenticated
  using (user_id = auth.uid() or private.is_admin());

-- ---------------------------------------------------------------- administración
create policy moderation_events_read on public.moderation_events for select to authenticated using (private.is_staff());
create policy admin_audit_logs_read on public.admin_audit_logs for select to authenticated using (private.is_admin());

-- Defensa adicional: el rol anónimo no puede escribir en ninguna tabla.
revoke insert, update, delete on all tables in schema public from anon;
