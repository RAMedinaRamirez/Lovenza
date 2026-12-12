-- Lovenza · Migración 0900: funciones RPC para usuarios.
-- Todas validan identidad y permisos en el servidor. Errores con códigos legibles por el cliente.

create or replace function private.require_uid() returns uuid
language plpgsql stable set search_path = pg_catalog, extensions as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if exists (select 1 from public.profiles where id = v and status in ('suspended', 'banned')) then
    raise exception 'account_suspended' using errcode = '42501';
  end if;
  return v;
end $$;

-- Clientes no pueden cambiar fecha de nacimiento, teléfono ni la solicitud de borrado directamente.
create or replace function private.guard_profile_private_update() returns trigger
language plpgsql set search_path = pg_catalog, extensions as $$
begin
  if private.is_client_request() and (
       new.birth_date <> old.birth_date or new.phone_e164 is distinct from old.phone_e164
       or new.deletion_requested_at is distinct from old.deletion_requested_at
       or new.user_id <> old.user_id) then
    raise exception 'forbidden_field_change' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profile_private_guard before update on public.profile_private
  for each row execute function private.guard_profile_private_update();

-- ---------------------------------------------------------------- perfil
-- Envía el perfil de una mujer a revisión. Requiere foto principal y correo confirmado.
create or replace function public.submit_profile_for_review() returns public.profile_status
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid(); p record;
begin
  select * into p from public.profiles where id = v_uid for update;
  if p.gender <> 'woman' then raise exception 'only_women_profiles_need_review' using errcode = '22023'; end if;
  if p.status not in ('draft', 'rejected') then return p.status; end if;
  if not exists (select 1 from public.profile_photos where user_id = v_uid and is_primary) then
    raise exception 'primary_photo_required' using errcode = '22023';
  end if;
  update public.profiles set status = 'pending_review' where id = v_uid;
  return 'pending_review';
end $$;

create or replace function public.touch_activity() returns void
language sql security definer set search_path = pg_catalog, extensions as $$
  update public.profiles set last_active_at = now() where id = auth.uid()
$$;

-- ---------------------------------------------------------------- ubicación
-- Guarda la coordenada exacta (privada) y, si la persona lo permite, actualiza su zona pública.
-- Devuelve solo la celda pública; jamás la coordenada.
create or replace function public.update_my_location(p_lat double precision, p_lng double precision, p_accuracy_m integer default null)
returns text language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  v_new extensions.geography;
  v_old record;
  v_kmh double precision;
  v_cell text;
  a record;
begin
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'invalid_coordinates' using errcode = '22023';
  end if;
  perform private.consume_rate_limit(v_uid, 'location_update', private.setting_int('location', 'updates_per_hour', 30), 3600);

  v_new := extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography;
  select position, updated_at into v_old from public.locations_private where user_id = v_uid;
  if found then
    v_kmh := extensions.st_distance(v_old.position, v_new) / 1000.0
             / greatest(extract(epoch from now() - v_old.updated_at) / 3600.0, 1.0 / 60);
    if v_kmh > private.setting_int('location', 'max_speed_kmh', 900) then
      raise exception 'implausible_location_jump' using errcode = '22023';
    end if;
  end if;

  insert into public.locations_private as l (user_id, position, accuracy_m, updated_at)
  values (v_uid, v_new, p_accuracy_m, now())
  on conflict (user_id) do update set position = excluded.position, accuracy_m = excluded.accuracy_m, updated_at = now();

  v_cell := private.public_cell(v_new);
  select * into a from public.availability where user_id = v_uid;
  if a.allow_location_updates and a.status in ('available_now', 'available_soon') then
    update public.availability
       set public_cell = v_cell, public_point = private.display_point(v_cell, v_uid), location_updated_at = now()
     where user_id = v_uid;
  end if;
  return v_cell;
end $$;

-- Cambia la disponibilidad y los controles de visibilidad.
create or replace function public.set_availability(
  p_status public.availability_status,
  p_visible_in_search boolean default null,
  p_allow_location_updates boolean default null,
  p_available_until timestamptz default null)
returns public.availability language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  v_pos extensions.geography;
  v_cell text;
  r public.availability;
begin
  if (select gender from public.profiles where id = v_uid) <> 'woman' then
    raise exception 'availability_only_for_women' using errcode = '22023';
  end if;
  update public.availability set
    status = p_status,
    visible_in_search = coalesce(p_visible_in_search, case when p_status in ('available_now','available_soon') then true else visible_in_search end),
    allow_location_updates = coalesce(p_allow_location_updates, allow_location_updates),
    available_until = p_available_until,
    status_changed_at = now()
  where user_id = v_uid returning * into r;

  if r.status in ('unavailable', 'hidden') or not r.visible_in_search then
    -- Desaparece al instante de los resultados y deja de publicarse su zona.
    update public.availability set public_cell = null, public_point = null, location_updated_at = null
    where user_id = v_uid returning * into r;
  elsif r.allow_location_updates then
    select position into v_pos from public.locations_private where user_id = v_uid;
    if v_pos is not null then
      v_cell := private.public_cell(v_pos);
      update public.availability set public_cell = v_cell, public_point = private.display_point(v_cell, v_uid),
             location_updated_at = now()
      where user_id = v_uid returning * into r;
    end if;
  end if;
  return r;
end $$;

-- ---------------------------------------------------------------- búsqueda
-- Búsqueda por radio. El origen NO lo envía el cliente: es la ubicación guardada de quien busca,
-- reducida a su celda. Distancias aproximadas en tramos de 5 km. Con límite de consultas.
create or replace function public.search_nearby_profiles(
  p_radius_km integer default 10,
  p_min_age integer default 18,
  p_max_age integer default 99,
  p_languages text[] default null,
  p_interest_slugs text[] default null,
  p_only_available_now boolean default false,
  p_limit integer default 50)
returns table (
  profile_id uuid, display_name text, age integer, city_name text, primary_photo_path text,
  availability public.availability_status, distance_km integer, display_lat double precision,
  display_lng double precision, is_favorite boolean, is_boosted boolean)
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  cfg jsonb := coalesce(private.setting('search'), '{}'::jsonb);
  v_origin extensions.geography;
  v_ttl integer := coalesce((cfg ->> 'available_now_ttl_hours')::integer, 8);
begin
  if not (to_jsonb(p_radius_km) <@ coalesce(cfg -> 'allowed_radii_km', '[5,10,25,50,100]'::jsonb)) then
    raise exception 'invalid_radius' using errcode = '22023';
  end if;
  perform private.consume_rate_limit(v_uid, 'search', coalesce((cfg ->> 'searches_per_hour')::integer, 60), 3600);

  select private.cell_center(private.public_cell(l.position)) into v_origin
  from public.locations_private l where l.user_id = v_uid;
  if v_origin is null then raise exception 'location_required' using errcode = '22023'; end if;

  return query
  select p.id, p.display_name, private.age_of(p.id), c.name,
         (select ph.storage_path from public.profile_photos ph
           where ph.user_id = p.id and ph.is_primary and ph.moderation_status = 'approved'),
         a.status,
         private.bucket_distance_km(extensions.st_distance(v_origin, private.cell_center(a.public_cell))),
         extensions.st_y(a.public_point::extensions.geometry),
         extensions.st_x(a.public_point::extensions.geometry),
         exists (select 1 from public.favorites f where f.user_id = v_uid and f.target_id = p.id),
         exists (select 1 from public.profile_boosts b where b.user_id = p.id and now() between b.starts_at and b.ends_at)
  from public.availability a
  join public.profiles p on p.id = a.user_id
  left join public.cities c on c.id = p.city_id
  where p.gender = 'woman' and p.status = 'approved' and p.id <> v_uid
    and a.visible_in_search and a.public_cell is not null
    and (a.status = 'available_soon' or (a.status = 'available_now' and a.location_updated_at > now() - make_interval(hours => v_ttl)))
    and (not p_only_available_now or a.status = 'available_now')
    and (a.available_until is null or a.available_until > now())
    and extensions.st_dwithin(v_origin, private.cell_center(a.public_cell), p_radius_km * 1000.0)
    and not private.is_blocked_between(v_uid, p.id)
    and private.age_of(p.id) between greatest(p_min_age, 18) and least(p_max_age, 99)
    and (p_languages is null or p.languages && p_languages)
    and (p_interest_slugs is null or exists (
          select 1 from public.profile_interests pi join public.interests i on i.id = pi.interest_id
          where pi.user_id = p.id and i.slug = any(p_interest_slugs)))
  order by 11 desc, 7 asc, p.last_active_at desc nulls last
  limit least(greatest(p_limit, 1), coalesce((cfg ->> 'max_results')::integer, 50));
end $$;

-- Listado por ciudad (visitantes o usuarios sin ubicación). Sin distancias ni puntos en el mapa.
create or replace function public.search_profiles_in_city(p_city_id bigint, p_limit integer default 30)
returns table (profile_id uuid, display_name text, age integer, city_name text, primary_photo_path text,
               availability public.availability_status)
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null and not coalesce((private.setting('guest_browsing') ->> 'enabled')::boolean, false) then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_uid is not null then
    perform private.consume_rate_limit(v_uid, 'search', private.setting_int('search', 'searches_per_hour', 60), 3600);
  end if;
  return query
  select p.id, p.display_name, private.age_of(p.id), c.name,
         (select ph.storage_path from public.profile_photos ph
           where ph.user_id = p.id and ph.is_primary and ph.moderation_status = 'approved'),
         a.status
  from public.profiles p
  join public.availability a on a.user_id = p.id
  join public.cities c on c.id = p.city_id
  where p.city_id = p_city_id and p.gender = 'woman' and p.status = 'approved'
    and a.status <> 'hidden' and a.visible_in_search
    and (v_uid is null or (p.id <> v_uid and not private.is_blocked_between(v_uid, p.id)))
  order by (a.status = 'available_now') desc, p.last_active_at desc nulls last
  limit least(greatest(p_limit, 1), 50);
end $$;

-- Tarjeta de perfil con edad calculada (sin fecha de nacimiento).
create or replace function public.get_profile_card(p_profile_id uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := auth.uid(); p record;
begin
  if not private.can_view_profile(v_uid, p_profile_id) then
    raise exception 'profile_not_found' using errcode = 'P0002';
  end if;
  select pr.*, c.name as city_name into p from public.profiles pr left join public.cities c on c.id = pr.city_id
  where pr.id = p_profile_id;
  return jsonb_build_object(
    'id', p.id, 'gender', p.gender, 'display_name', p.display_name,
    'bio', case when p.bio_moderation = 'approved' or p.id = v_uid then p.bio end,
    'age', private.age_of(p.id), 'city', p.city_name, 'languages', p.languages, 'looking_for', p.looking_for,
    'last_active_at', case when p.last_active_at > now() - interval '15 minutes' then 'online'
                           when p.last_active_at > now() - interval '1 day' then 'today' else 'earlier' end,
    'availability', (select a.status from public.availability a where a.user_id = p.id and p.gender = 'woman'),
    'photos', coalesce((select jsonb_agg(ph.storage_path order by ph.is_primary desc, ph.position)
                        from public.profile_photos ph
                        where ph.user_id = p.id and (ph.moderation_status = 'approved' or p.id = v_uid)), '[]'::jsonb),
    'interests', coalesce((select jsonb_agg(i.slug) from public.profile_interests pi
                           join public.interests i on i.id = pi.interest_id where pi.user_id = p.id), '[]'::jsonb),
    'is_favorite', exists (select 1 from public.favorites f where f.user_id = v_uid and f.target_id = p.id)
  );
end $$;

-- ---------------------------------------------------------------- solicitudes
create or replace function public.send_contact_request(p_recipient uuid, p_message text default null)
returns uuid language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  r record;
  v_id uuid;
begin
  if not private.is_phone_verified(v_uid) then
    raise exception 'phone_verification_required' using errcode = '42501';
  end if;
  select p.id, p.gender, p.status, p.accepts_requests_from into r from public.profiles p where p.id = p_recipient;
  if not found or r.status <> 'approved' or r.gender <> 'woman' or p_recipient = v_uid
     or private.is_blocked_between(v_uid, p_recipient) then
    raise exception 'recipient_unavailable' using errcode = '42501';
  end if;
  if r.accepts_requests_from = 'nobody' then
    raise exception 'recipient_not_accepting_requests' using errcode = '42501';
  end if;
  if r.accepts_requests_from = 'verified_only' and not private.is_phone_verified(v_uid) then
    raise exception 'recipient_requires_verified_senders' using errcode = '42501';
  end if;
  if exists (select 1 from public.contact_requests where sender_id = v_uid and recipient_id = p_recipient
             and status = 'rejected' and responded_at > now() - interval '30 days') then
    raise exception 'recently_rejected' using errcode = '42501';
  end if;
  perform private.consume_rate_limit(v_uid, 'contact_request', private.setting_int('messaging', 'requests_per_day', 20), 86400);

  begin
    insert into public.contact_requests (sender_id, recipient_id, message)
    values (v_uid, p_recipient, nullif(trim(p_message), '')) returning id into v_id;
  exception when unique_violation then
    raise exception 'duplicate_request' using errcode = '23505';
  end;
  perform private.notify(p_recipient, 'contact_request', jsonb_build_object('request_id', v_id, 'from', v_uid));
  return v_id;
end $$;

-- La destinataria acepta o rechaza. Al aceptar se abre una conversación.
create or replace function public.respond_contact_request(p_request_id uuid, p_accept boolean)
returns uuid language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid(); r record; v_conv uuid;
begin
  select * into r from public.contact_requests where id = p_request_id for update;
  if not found or r.recipient_id <> v_uid then raise exception 'request_not_found' using errcode = 'P0002'; end if;
  if r.status <> 'pending' then raise exception 'request_not_pending' using errcode = '22023'; end if;

  if not p_accept then
    update public.contact_requests set status = 'rejected', responded_at = now() where id = p_request_id;
    return null;
  end if;
  update public.contact_requests set status = 'accepted', responded_at = now() where id = p_request_id;
  insert into public.conversations (request_id) values (p_request_id) returning id into v_conv;
  insert into public.conversation_members (conversation_id, user_id) values (v_conv, r.sender_id), (v_conv, r.recipient_id);
  perform private.notify(r.sender_id, 'request_accepted', jsonb_build_object('request_id', p_request_id, 'conversation_id', v_conv));
  return v_conv;
end $$;

create or replace function public.cancel_contact_request(p_request_id uuid) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid();
begin
  update public.contact_requests set status = 'cancelled', responded_at = now()
  where id = p_request_id and sender_id = v_uid and status = 'pending';
  if not found then raise exception 'request_not_found' using errcode = 'P0002'; end if;
end $$;

-- ---------------------------------------------------------------- bloqueos
create or replace function public.block_user(p_target uuid) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid();
begin
  if p_target = v_uid then raise exception 'cannot_block_self' using errcode = '22023'; end if;
  insert into public.blocks (blocker_id, blocked_id) values (v_uid, p_target) on conflict do nothing;
  update public.contact_requests set status = 'blocked', responded_at = now()
  where status in ('pending', 'accepted')
    and ((sender_id = v_uid and recipient_id = p_target) or (sender_id = p_target and recipient_id = v_uid));
  update public.location_shares set revoked_at = now()
  where revoked_at is null and ((owner_id = v_uid and viewer_id = p_target) or (owner_id = p_target and viewer_id = v_uid));
  delete from public.favorites where (user_id = p_target and target_id = v_uid) or (user_id = v_uid and target_id = p_target);
end $$;

-- ---------------------------------------------------------------- conversación
create or replace function public.mark_conversation_read(p_conversation uuid) returns void
language sql security definer set search_path = pg_catalog, extensions as $$
  update public.conversation_members set last_read_at = now()
  where conversation_id = p_conversation and user_id = auth.uid()
$$;

create or replace function public.close_conversation(p_conversation uuid) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid();
begin
  if not private.is_conversation_member(p_conversation, v_uid) then
    raise exception 'conversation_not_found' using errcode = 'P0002';
  end if;
  update public.conversations set closed_at = now(), closed_by = v_uid where id = p_conversation and closed_at is null;
  update public.location_shares s set revoked_at = now()
  from public.conversation_members m
  where m.conversation_id = p_conversation and s.revoked_at is null
    and (s.owner_id = m.user_id or s.viewer_id = m.user_id) and (s.owner_id = v_uid or s.viewer_id = v_uid);
end $$;

create or replace function public.mark_notifications_read(p_ids uuid[] default null) returns void
language sql security definer set search_path = pg_catalog, extensions as $$
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null and (p_ids is null or id = any(p_ids))
$$;

-- ---------------------------------------------------------------- ubicación exacta compartida
-- Solo con alguien con quien hay una conversación abierta, con caducidad (máx. 24 h) y revocable.
create or replace function public.share_exact_location(p_viewer uuid, p_minutes integer)
returns uuid language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid(); v_id uuid;
begin
  if p_minutes is null or p_minutes < 5 or p_minutes > 1440 then
    raise exception 'invalid_duration' using errcode = '22023';
  end if;
  if private.is_blocked_between(v_uid, p_viewer) or not exists (
       select 1 from public.conversation_members a
       join public.conversation_members b on b.conversation_id = a.conversation_id
       join public.conversations c on c.id = a.conversation_id
       where a.user_id = v_uid and b.user_id = p_viewer and c.closed_at is null) then
    raise exception 'no_open_conversation' using errcode = '42501';
  end if;
  update public.location_shares set revoked_at = now()
  where owner_id = v_uid and viewer_id = p_viewer and revoked_at is null;
  insert into public.location_shares (owner_id, viewer_id, expires_at)
  values (v_uid, p_viewer, now() + make_interval(mins => p_minutes)) returning id into v_id;
  perform private.notify(p_viewer, 'location_shared', jsonb_build_object('share_id', v_id, 'from', v_uid));
  return v_id;
end $$;

create or replace function public.revoke_location_share(p_share_id uuid) returns void
language sql security definer set search_path = pg_catalog, extensions as $$
  update public.location_shares set revoked_at = now()
  where id = p_share_id and owner_id = auth.uid() and revoked_at is null
$$;

create or replace function public.get_shared_location(p_owner uuid)
returns table (lat double precision, lng double precision, accuracy_m integer, updated_at timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid(); v_exp timestamptz;
begin
  select s.expires_at into v_exp from public.location_shares s
  where s.owner_id = p_owner and s.viewer_id = v_uid and s.revoked_at is null and s.expires_at > now()
  order by s.created_at desc limit 1;
  if v_exp is null or private.is_blocked_between(v_uid, p_owner) then
    raise exception 'no_active_share' using errcode = '42501';
  end if;
  return query select extensions.st_y(l.position::extensions.geometry), extensions.st_x(l.position::extensions.geometry),
                      l.accuracy_m, l.updated_at, v_exp
               from public.locations_private l where l.user_id = p_owner;
end $$;

-- ---------------------------------------------------------------- créditos
-- Gasta créditos en destacar el perfil durante N horas.
create or replace function public.boost_profile(p_hours integer) returns uuid
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  v_cost integer := p_hours * private.setting_int('credits', 'boost_cost_per_hour', 50);
  v_id uuid;
begin
  if p_hours is null or p_hours < 1 or p_hours > 72 then raise exception 'invalid_duration' using errcode = '22023'; end if;
  if (select status from public.profiles where id = v_uid) <> 'approved' then
    raise exception 'profile_not_approved' using errcode = '42501';
  end if;
  update public.credit_wallets set balance = balance - v_cost, updated_at = now()
  where user_id = v_uid and balance >= v_cost;
  if not found then raise exception 'insufficient_credits' using errcode = '22023'; end if;
  insert into public.profile_boosts (user_id, ends_at, credits_spent)
  values (v_uid, now() + make_interval(hours => p_hours), v_cost) returning id into v_id;
  insert into public.credit_transactions (user_id, amount, kind, reason, reference_id, created_by)
  values (v_uid, -v_cost, 'spend_boost', format('Perfil destacado %s h', p_hours), v_id::text, v_uid);
  return v_id;
end $$;

-- ---------------------------------------------------------------- cuenta
create or replace function public.request_account_deletion() returns void
language sql security definer set search_path = pg_catalog, extensions as $$
  update public.profile_private set deletion_requested_at = now() where user_id = auth.uid();
  update public.availability set status = 'hidden', visible_in_search = false, public_cell = null, public_point = null
  where user_id = auth.uid();
$$;

-- Permisos: solo usuarios autenticados, salvo el listado por ciudad y la tarjeta de perfil.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.search_profiles_in_city(bigint, integer), public.get_profile_card(uuid) to anon;
