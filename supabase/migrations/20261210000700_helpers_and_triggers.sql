-- Lovenza · Migración 0700: funciones auxiliares (esquema private) y disparadores.
-- Las funciones de private no se exponen por la API REST; solo se usan en políticas y RPC.

grant usage on schema private to anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;

-- ---------------------------------------------------------------- roles
create or replace function private.has_any_role(p_uid uuid, p_roles public.app_role[])
returns boolean language sql stable security definer set search_path = pg_catalog, extensions as $$
  select exists (select 1 from public.user_roles r where r.user_id = p_uid and r.role = any(p_roles))
$$;

create or replace function private.is_staff() returns boolean
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select private.has_any_role(auth.uid(), array['moderator','admin','superadmin']::public.app_role[])
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select private.has_any_role(auth.uid(), array['admin','superadmin']::public.app_role[])
$$;

-- ¿Se está ejecutando una petición directa de un cliente (no una RPC privilegiada)?
create or replace function private.is_client_request() returns boolean
language sql stable set search_path = pg_catalog, extensions as $$
  select current_user in ('anon', 'authenticated')
$$;

-- ---------------------------------------------------------------- configuración
create or replace function private.setting(p_key text) returns jsonb
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select value from public.app_settings where key = p_key
$$;

create or replace function private.setting_int(p_key text, p_path text, p_default integer) returns integer
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select coalesce((private.setting(p_key) ->> p_path)::integer, p_default)
$$;

-- ---------------------------------------------------------------- relaciones
create or replace function private.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  )
$$;

create or replace function private.is_conversation_member(p_conversation uuid, p_uid uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select exists (select 1 from public.conversation_members m where m.conversation_id = p_conversation and m.user_id = p_uid)
$$;

create or replace function private.have_connection(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select exists (
    select 1 from public.contact_requests r
    where ((r.sender_id = a and r.recipient_id = b) or (r.sender_id = b and r.recipient_id = a))
      and r.status in ('pending', 'accepted')
  )
$$;

create or replace function private.is_phone_verified(p_uid uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select exists (select 1 from auth.users u where u.id = p_uid and u.phone_confirmed_at is not null)
      or exists (select 1 from public.user_verifications v where v.user_id = p_uid and v.kind = 'phone' and v.status = 'approved')
$$;

-- ¿Puede p_viewer (null = visitante) ver el perfil p_target?
create or replace function private.can_view_profile(p_viewer uuid, p_target uuid) returns boolean
language plpgsql stable security definer set search_path = pg_catalog, extensions as $$
declare
  t record;
  v_hidden boolean;
begin
  if p_viewer is not null and p_viewer = p_target then return true; end if;
  if p_viewer is not null and private.has_any_role(p_viewer, array['moderator','admin','superadmin']::public.app_role[]) then
    return true;
  end if;
  select id, gender, status into t from public.profiles where id = p_target;
  if not found or t.status <> 'approved' then return false; end if;
  if p_viewer is not null and private.is_blocked_between(p_viewer, p_target) then return false; end if;
  if p_viewer is not null and exists (select 1 from public.profiles where id = p_viewer and status in ('suspended','banned')) then
    return false;
  end if;

  if t.gender = 'woman' then
    select a.status = 'hidden' into v_hidden from public.availability a where a.user_id = p_target;
    if coalesce(v_hidden, false) then
      return p_viewer is not null and private.have_connection(p_viewer, p_target);
    end if;
    if p_viewer is null then
      return coalesce((private.setting('guest_browsing') ->> 'enabled')::boolean, false);
    end if;
    return true;
  end if;

  -- Los perfiles de hombres solo los ve quien tiene una solicitud o conversación con ellos.
  return p_viewer is not null and private.have_connection(p_viewer, p_target);
end $$;

-- ---------------------------------------------------------------- límites de uso
create or replace function private.consume_rate_limit(p_uid uuid, p_bucket text, p_max integer, p_window_seconds integer)
returns void language plpgsql volatile security definer set search_path = pg_catalog, extensions as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.rate_limits as rl (user_id, bucket, window_start, hits)
  values (p_uid, p_bucket, v_window, 1)
  on conflict (user_id, bucket, window_start) do update set hits = rl.hits + 1
  returning hits into v_hits;
  if v_hits > p_max then
    raise exception 'rate_limited:%', p_bucket using errcode = 'P0429';
  end if;
end $$;

-- ---------------------------------------------------------------- geografía
-- Zona pública: celda geohash y un punto de visualización determinista dentro de la celda.
-- El punto no se acerca a la coordenada real: solo depende de la celda, del usuario y del día.
create or replace function private.public_cell(p_position extensions.geography) returns text
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select extensions.st_geohash(p_position::extensions.geometry, private.setting_int('search', 'grid_precision', 5))
$$;

create or replace function private.cell_center(p_cell text) returns extensions.geography
language sql immutable set search_path = pg_catalog, extensions as $$
  select extensions.st_centroid(extensions.st_geomfromgeohash(p_cell))::extensions.geography
$$;

create or replace function private.display_point(p_cell text, p_user uuid) returns extensions.geography
language plpgsql stable set search_path = pg_catalog, extensions as $$
declare
  box extensions.geometry := extensions.st_geomfromgeohash(p_cell);
  h text := md5(p_user::text || p_cell || current_date::text);
  fx double precision := 0.15 + 0.7 * (('x' || substr(h, 1, 8))::bit(32)::bigint::double precision / 4294967295);
  fy double precision := 0.15 + 0.7 * (('x' || substr(h, 9, 8))::bit(32)::bigint::double precision / 4294967295);
begin
  return extensions.st_setsrid(extensions.st_makepoint(
    extensions.st_xmin(box) + fx * (extensions.st_xmax(box) - extensions.st_xmin(box)),
    extensions.st_ymin(box) + fy * (extensions.st_ymax(box) - extensions.st_ymin(box))
  ), 4326)::extensions.geography;
end $$;

-- Distancia aproximada en km redondeada hacia arriba a múltiplos de 5 (mínimo 5).
create or replace function private.bucket_distance_km(p_meters double precision) returns integer
language sql immutable set search_path = pg_catalog, extensions as $$
  select greatest(5, (ceil(p_meters / 5000.0) * 5)::integer)
$$;

create or replace function private.age_of(p_uid uuid) returns integer
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select extract(year from age(current_date, birth_date))::integer from public.profile_private where user_id = p_uid
$$;

-- ---------------------------------------------------------------- créditos
create or replace function private.grant_credits(p_uid uuid, p_amount integer, p_kind public.credit_tx_kind,
  p_reason text, p_reference text, p_actor uuid default null)
returns boolean language plpgsql volatile security definer set search_path = pg_catalog, extensions as $$
begin
  insert into public.credit_transactions (user_id, amount, kind, reason, reference_id, created_by)
  values (p_uid, p_amount, p_kind, p_reason, p_reference, p_actor)
  on conflict do nothing;
  if not found then return false; end if;  -- premio ya otorgado
  insert into public.credit_wallets as w (user_id, balance) values (p_uid, greatest(p_amount, 0))
  on conflict (user_id) do update set balance = w.balance + p_amount, updated_at = now();
  return true;
end $$;

-- ---------------------------------------------------------------- auditoría
create or replace function private.audit(p_action text, p_target_type text, p_target_id text, p_details jsonb default '{}')
returns void language sql volatile security definer set search_path = pg_catalog, extensions as $$
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), p_action, p_target_type, p_target_id, coalesce(p_details, '{}'::jsonb))
$$;

-- ---------------------------------------------------------------- notificaciones
create or replace function private.notify(p_uid uuid, p_kind text, p_payload jsonb)
returns void language sql volatile security definer set search_path = pg_catalog, extensions as $$
  insert into public.notifications (user_id, kind, payload) values (p_uid, p_kind, p_payload)
$$;

-- ============================================================================ DISPARADORES

create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = pg_catalog, extensions as $$
begin new.updated_at := now(); return new; end $$;

create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger profile_private_touch before update on public.profile_private for each row execute function private.touch_updated_at();
create trigger availability_touch before update on public.availability for each row execute function private.touch_updated_at();
create trigger payments_touch before update on public.payments for each row execute function private.touch_updated_at();

-- Alta de usuario: crea perfil, datos privados, disponibilidad, monedero y referidos.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_gender public.user_gender := (m ->> 'gender')::public.user_gender;
  v_birth date := (m ->> 'birth_date')::date;
  v_code text := upper(nullif(m ->> 'referral_code', ''));
  v_referrer uuid;
begin
  if v_gender is null then raise exception 'gender_required' using errcode = '22023'; end if;
  if v_birth is null or v_birth > current_date - interval '18 years' then
    raise exception 'must_be_adult' using errcode = '22023';
  end if;

  insert into public.profiles (id, gender, display_name, country_code, city_id, status, is_demo)
  values (
    new.id, v_gender,
    coalesce(nullif(trim(m ->> 'display_name'), ''), 'Usuario'),
    coalesce(nullif(m ->> 'country_code', ''), 'CO'),
    nullif(m ->> 'city_id', '')::bigint,
    case when v_gender = 'man' then 'approved'::public.profile_status else 'draft'::public.profile_status end,
    coalesce((m ->> 'is_demo')::boolean, false)
  );

  insert into public.profile_private (user_id, birth_date, phone_e164, locale, terms_accepted_at)
  values (new.id, v_birth, new.phone, coalesce(nullif(m ->> 'locale', ''), 'es'),
          case when (m ->> 'terms_accepted')::boolean then now() end);

  insert into public.availability (user_id) values (new.id);
  insert into public.user_verifications (user_id, kind, status, verified_at)
  values (new.id, 'email', case when new.email_confirmed_at is not null then 'approved'::public.verification_status else 'pending' end, new.email_confirmed_at),
         (new.id, 'phone', case when new.phone_confirmed_at is not null then 'approved'::public.verification_status else 'pending' end, new.phone_confirmed_at);

  if v_gender = 'woman' then
    insert into public.credit_wallets (user_id) values (new.id);
    insert into public.referral_codes (code, user_id)
    values (upper(substr(replace(new.id::text, '-', ''), 1, 8)), new.id);
    if v_code is not null then
      select rc.user_id into v_referrer from public.referral_codes rc where rc.code = v_code;
      if v_referrer is not null and v_referrer <> new.id then
        insert into public.referrals (referrer_id, referred_id, code) values (v_referrer, new.id, v_code);
      end if;
    end if;
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Sincroniza confirmaciones de correo y teléfono desde Supabase Auth.
create or replace function private.handle_user_confirmations() returns trigger
language plpgsql security definer set search_path = pg_catalog, extensions as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.user_verifications set status = 'approved', verified_at = new.email_confirmed_at
    where user_id = new.id and kind = 'email';
  end if;
  if new.phone_confirmed_at is not null and old.phone_confirmed_at is null then
    update public.user_verifications set status = 'approved', verified_at = new.phone_confirmed_at
    where user_id = new.id and kind = 'phone';
    update public.profile_private set phone_e164 = new.phone where user_id = new.id;
  end if;
  return new;
end $$;

create trigger on_auth_user_confirmed after update on auth.users
  for each row execute function private.handle_user_confirmations();

-- Un cliente no puede cambiarse el estado, el género ni marcarse como demo.
create or replace function private.guard_profile_update() returns trigger
language plpgsql set search_path = pg_catalog, extensions as $$
begin
  if private.is_client_request() then
    if new.id <> old.id or new.gender <> old.gender or new.status <> old.status
       or new.is_demo <> old.is_demo or new.bio_moderation <> old.bio_moderation
       or new.last_active_at is distinct from old.last_active_at then
      raise exception 'forbidden_field_change' using errcode = '42501';
    end if;
    if new.bio is distinct from old.bio then
      new.bio_moderation := 'pending';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function private.guard_profile_update();

-- Las fotos entran siempre pendientes de moderación y en la carpeta del propio usuario.
create or replace function private.guard_photo_write() returns trigger
language plpgsql set search_path = pg_catalog, extensions as $$
begin
  if private.is_client_request() then
    if tg_op = 'INSERT' then
      new.moderation_status := 'pending';
      if split_part(new.storage_path, '/', 1) <> new.user_id::text then
        raise exception 'invalid_storage_path' using errcode = '42501';
      end if;
    elsif new.moderation_status <> old.moderation_status or new.storage_path <> old.storage_path
          or new.user_id <> old.user_id then
      raise exception 'forbidden_field_change' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger profile_photos_guard before insert or update on public.profile_photos
  for each row execute function private.guard_photo_write();

-- Mensajes: límite de envío, moderación de fotos y bloqueos.
create or replace function private.before_message_insert() returns trigger
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_other uuid;
begin
  perform private.consume_rate_limit(new.sender_id, 'message', private.setting_int('messaging', 'messages_per_minute', 20), 60);
  select user_id into v_other from public.conversation_members
  where conversation_id = new.conversation_id and user_id <> new.sender_id limit 1;
  if v_other is not null and private.is_blocked_between(new.sender_id, v_other) then
    raise exception 'blocked' using errcode = '42501';
  end if;
  new.moderation_status := case when new.photo_path is null then 'approved'::public.moderation_status else 'pending' end;
  new.created_at := now();
  return new;
end $$;

create trigger messages_before_insert before insert on public.messages
  for each row execute function private.before_message_insert();

create or replace function private.after_message_insert() returns trigger
language plpgsql security definer set search_path = pg_catalog, extensions as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  update public.conversation_members set last_read_at = new.created_at
  where conversation_id = new.conversation_id and user_id = new.sender_id;
  insert into public.notifications (user_id, kind, payload)
  select m.user_id, 'message', jsonb_build_object('conversation_id', new.conversation_id, 'message_id', new.id)
  from public.conversation_members m
  where m.conversation_id = new.conversation_id and m.user_id <> new.sender_id;
  return new;
end $$;

create trigger messages_after_insert after insert on public.messages
  for each row execute function private.after_message_insert();

-- Al aprobar el perfil de una mujer: bono de bienvenida y premios por referidos.
create or replace function private.on_profile_approved() returns trigger
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  cfg jsonb := coalesce(private.setting('credits'), '{}'::jsonb);
  v_given integer;
  r record;
  v_verified integer;
  ms jsonb;
begin
  if new.gender <> 'woman' or new.status <> 'approved' or old.status = 'approved' or new.is_demo then
    return new;
  end if;

  select count(*) into v_given from public.credit_transactions where kind = 'welcome_bonus';
  if v_given < coalesce((cfg ->> 'welcome_bonus_limit')::integer, 100) then
    perform private.grant_credits(new.id, coalesce((cfg ->> 'welcome_bonus_amount')::integer, 500),
      'welcome_bonus', 'Bono de bienvenida: primeras usuarias', 'welcome');
  end if;

  for r in update public.referrals set status = 'verified', verified_at = now()
           where referred_id = new.id and status = 'pending' returning * loop
    perform private.grant_credits(r.referrer_id, coalesce((cfg ->> 'referral_reward')::integer, 100),
      'referral_reward', 'Invitación verificada', r.id::text);
    select count(*) into v_verified from public.referrals where referrer_id = r.referrer_id and status = 'verified';
    for ms in select * from jsonb_array_elements(coalesce(cfg -> 'milestones', '[]'::jsonb)) loop
      if v_verified >= (ms ->> 'count')::integer then
        perform private.grant_credits(r.referrer_id, (ms ->> 'amount')::integer, 'referral_milestone',
          format('Hito de %s referidas verificadas', ms ->> 'count'), 'milestone_' || (ms ->> 'count'));
      end if;
    end loop;
    perform private.notify(r.referrer_id, 'referral_verified', jsonb_build_object('referral_id', r.id));
  end loop;
  return new;
end $$;

create trigger profiles_on_approved after update of status on public.profiles
  for each row execute function private.on_profile_approved();

-- El registro de auditoría y el historial de créditos son inmutables para clientes y service_role.
-- (Las acciones en cascada de claves foráneas, que ejecuta el propietario, siguen funcionando.)
create or replace function private.forbid_change() returns trigger
language plpgsql set search_path = pg_catalog, extensions as $$
begin
  if current_user in ('anon', 'authenticated', 'service_role') then
    raise exception 'immutable_table' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

create trigger admin_audit_logs_immutable before update or delete on public.admin_audit_logs
  for each row execute function private.forbid_change();
create trigger credit_transactions_immutable before update or delete on public.credit_transactions
  for each row execute function private.forbid_change();

-- Permisos de ejecución de las funciones auxiliares usadas en políticas.
revoke execute on all functions in schema private from public;
grant execute on function private.is_staff(), private.is_admin(), private.is_blocked_between(uuid, uuid),
  private.is_conversation_member(uuid, uuid), private.can_view_profile(uuid, uuid),
  private.is_client_request(), private.have_connection(uuid, uuid)
  to anon, authenticated;
