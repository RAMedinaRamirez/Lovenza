-- Lovenza · Migración 1000: funciones del panel administrativo. Todas auditadas.

create or replace function private.require_staff(p_admin_only boolean default false) returns uuid
language plpgsql stable set search_path = pg_catalog, extensions as $$
begin
  if auth.uid() is null or not (case when p_admin_only then private.is_admin() else private.is_staff() end) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create or replace function public.admin_set_profile_status(p_user uuid, p_status public.profile_status, p_notes text default null)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff(); v_old public.profile_status;
begin
  if p_status in ('banned') and not private.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select status into v_old from public.profiles where id = p_user for update;
  if not found then raise exception 'profile_not_found' using errcode = 'P0002'; end if;
  if p_status = 'approved' and (select gender from public.profiles where id = p_user) = 'woman'
     and not exists (select 1 from public.identity_verifications where user_id = p_user and status = 'approved')
     and not (select is_demo from public.profiles where id = p_user) then
    raise exception 'identity_not_verified' using errcode = '22023';
  end if;
  update public.profiles set status = p_status where id = p_user;
  if p_status in ('suspended', 'banned') then
    update public.availability set status = 'hidden', visible_in_search = false, public_cell = null, public_point = null
    where user_id = p_user;
  end if;
  insert into public.moderation_events (target_type, target_id, action, moderator_id, notes)
  values ('profile', p_user::text, 'status:' || p_status, v_actor, p_notes);
  perform private.audit('profile.set_status', 'profile', p_user::text,
    jsonb_build_object('from', v_old, 'to', p_status, 'notes', p_notes));
  perform private.notify(p_user, 'profile_status', jsonb_build_object('status', p_status));
end $$;

create or replace function public.admin_review_identity(p_verification_id uuid, p_approve boolean, p_notes text default null)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff(); v_user uuid;
begin
  update public.identity_verifications
     set status = case when p_approve then 'approved'::public.verification_status else 'rejected' end,
         reviewed_by = v_actor, reviewed_at = now()
   where id = p_verification_id returning user_id into v_user;
  if v_user is null then raise exception 'verification_not_found' using errcode = 'P0002'; end if;
  if p_approve then
    insert into public.user_verifications (user_id, kind, status, provider, verified_at)
    values (v_user, 'age', 'approved', 'identity_review', now())
    on conflict (user_id, kind) do update set status = 'approved', verified_at = now();
  end if;
  perform private.audit('identity.review', 'identity_verification', p_verification_id::text,
    jsonb_build_object('approved', p_approve, 'notes', p_notes));
end $$;

create or replace function public.admin_moderate_photo(p_photo_id uuid, p_status public.moderation_status, p_notes text default null)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff();
begin
  update public.profile_photos set moderation_status = p_status where id = p_photo_id;
  if not found then raise exception 'photo_not_found' using errcode = 'P0002'; end if;
  insert into public.moderation_events (target_type, target_id, action, moderator_id, notes)
  values ('photo', p_photo_id::text, 'status:' || p_status, v_actor, p_notes);
  perform private.audit('photo.moderate', 'photo', p_photo_id::text, jsonb_build_object('status', p_status));
end $$;

create or replace function public.admin_moderate_bio(p_user uuid, p_status public.moderation_status)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff();
begin
  update public.profiles set bio_moderation = p_status where id = p_user;
  insert into public.moderation_events (target_type, target_id, action, moderator_id)
  values ('bio', p_user::text, 'status:' || p_status, v_actor);
  perform private.audit('bio.moderate', 'profile', p_user::text, jsonb_build_object('status', p_status));
end $$;

create or replace function public.admin_resolve_report(p_report_id uuid, p_status public.report_status, p_notes text default null)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff();
begin
  update public.reports set status = p_status, resolution_notes = p_notes,
         resolved_by = case when p_status in ('resolved','dismissed') then v_actor end,
         resolved_at = case when p_status in ('resolved','dismissed') then now() end
   where id = p_report_id;
  if not found then raise exception 'report_not_found' using errcode = 'P0002'; end if;
  perform private.audit('report.resolve', 'report', p_report_id::text, jsonb_build_object('status', p_status, 'notes', p_notes));
end $$;

create or replace function public.admin_adjust_credits(p_user uuid, p_amount integer, p_reason text)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff(true);
begin
  if p_amount = 0 or p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'invalid_adjustment' using errcode = '22023';
  end if;
  update public.credit_wallets set balance = balance + p_amount, updated_at = now()
  where user_id = p_user and balance + p_amount >= 0;
  if not found then raise exception 'invalid_adjustment' using errcode = '22023'; end if;
  insert into public.credit_transactions (user_id, amount, kind, reason, created_by)
  values (p_user, p_amount, 'admin_adjustment', p_reason, v_actor);
  perform private.audit('credits.adjust', 'profile', p_user::text, jsonb_build_object('amount', p_amount, 'reason', p_reason));
end $$;

create or replace function public.admin_update_setting(p_key text, p_value jsonb)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff(true); v_old jsonb;
begin
  select value into v_old from public.app_settings where key = p_key for update;
  if not found then raise exception 'setting_not_found' using errcode = 'P0002'; end if;
  update public.app_settings set value = p_value, updated_at = now(), updated_by = v_actor where key = p_key;
  perform private.audit('setting.update', 'app_setting', p_key, jsonb_build_object('from', v_old, 'to', p_value));
end $$;

create or replace function public.admin_grant_role(p_user uuid, p_role public.app_role, p_grant boolean default true)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff(true);
begin
  if p_role in ('admin', 'superadmin') and not private.has_any_role(v_actor, array['superadmin']::public.app_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_grant then
    insert into public.user_roles (user_id, role, granted_by) values (p_user, p_role, v_actor) on conflict do nothing;
  else
    delete from public.user_roles where user_id = p_user and role = p_role;
  end if;
  perform private.audit(case when p_grant then 'role.grant' else 'role.revoke' end, 'profile', p_user::text,
    jsonb_build_object('role', p_role));
end $$;

create or replace function public.admin_dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, extensions as $$
begin
  perform private.require_staff();
  return jsonb_build_object(
    'users_total', (select count(*) from public.profiles where not is_demo),
    'women_verified', (select count(*) from public.profiles where gender = 'woman' and status = 'approved' and not is_demo),
    'women_pending_review', (select count(*) from public.profiles where gender = 'woman' and status = 'pending_review'),
    'men_registered', (select count(*) from public.profiles where gender = 'man' and not is_demo),
    'active_24h', (select count(*) from public.profiles where last_active_at > now() - interval '24 hours'),
    'new_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days' and not is_demo),
    'by_country', coalesce((select jsonb_object_agg(country_code, n) from (
        select coalesce(country_code, '--') as country_code, count(*) n from public.profiles where not is_demo group by 1) s), '{}'::jsonb),
    'by_city', coalesce((select jsonb_object_agg(name, n) from (
        select c.name, count(*) n from public.profiles p join public.cities c on c.id = p.city_id
        where not p.is_demo group by 1 order by 2 desc limit 20) s), '{}'::jsonb),
    'requests_7d', (select count(*) from public.contact_requests where created_at > now() - interval '7 days'),
    'open_conversations', (select count(*) from public.conversations where closed_at is null),
    'open_reports', (select count(*) from public.reports where status in ('open', 'reviewing')),
    'photos_pending', (select count(*) from public.profile_photos where moderation_status = 'pending')
  );
end $$;

revoke execute on function public.admin_set_profile_status(uuid, public.profile_status, text),
  public.admin_review_identity(uuid, boolean, text), public.admin_moderate_photo(uuid, public.moderation_status, text),
  public.admin_moderate_bio(uuid, public.moderation_status), public.admin_resolve_report(uuid, public.report_status, text),
  public.admin_adjust_credits(uuid, integer, text), public.admin_update_setting(text, jsonb),
  public.admin_grant_role(uuid, public.app_role, boolean), public.admin_dashboard_stats()
  from public, anon;
grant execute on function public.admin_set_profile_status(uuid, public.profile_status, text),
  public.admin_review_identity(uuid, boolean, text), public.admin_moderate_photo(uuid, public.moderation_status, text),
  public.admin_moderate_bio(uuid, public.moderation_status), public.admin_resolve_report(uuid, public.report_status, text),
  public.admin_adjust_credits(uuid, integer, text), public.admin_update_setting(text, jsonb),
  public.admin_grant_role(uuid, public.app_role, boolean), public.admin_dashboard_stats()
  to authenticated;
