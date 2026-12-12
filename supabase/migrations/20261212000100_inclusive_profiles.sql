-- Lovenza · Migración: perfiles inclusivos.
-- Cualquier persona adulta (incluidas personas trans y no binarias) tiene el mismo tipo de perfil:
-- todas pueden aparecer en el mapa, marcar disponibilidad, enviar y recibir solicitudes.
-- La identidad de género y la orientación son datos del perfil; "a quién quiero conocer" filtra la búsqueda.

-- ---------------------------------------------------------------- tipos y columnas
create type public.gender_identity as enum ('woman', 'man', 'trans_woman', 'trans_man', 'nonbinary', 'other');
create type public.sexual_orientation as enum ('heterosexual', 'gay', 'lesbian', 'bisexual', 'pansexual', 'queer', 'asexual', 'other');

alter table public.profiles alter column gender type public.gender_identity using gender::text::public.gender_identity;
alter table public.profiles
  add column orientation public.sexual_orientation,
  add column interested_in public.gender_identity[] not null default '{}',   -- vacío = cualquier persona
  add column pronouns text check (char_length(pronouns) <= 20);

alter table public.profiles drop constraint if exists profiles_looking_for_check;
alter table public.profiles add constraint profiles_looking_for_check
  check (looking_for <@ array['relationship','dating','casual','friendship','social_events','travel_companion']::text[]);

-- ---------------------------------------------------------------- alta de usuario (igual para todas las personas)
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_gender public.gender_identity;
  v_birth date := (m ->> 'birth_date')::date;
  v_code text := upper(nullif(m ->> 'referral_code', ''));
  v_referrer uuid;
begin
  begin
    v_gender := (m ->> 'gender')::public.gender_identity;
  exception when invalid_text_representation then v_gender := null;
  end;
  if v_gender is null then raise exception 'gender_required' using errcode = '22023'; end if;
  if v_birth is null or v_birth > current_date - interval '18 years' then
    raise exception 'must_be_adult' using errcode = '22023';
  end if;

  insert into public.profiles (id, gender, orientation, interested_in, looking_for, display_name, country_code, city_id, status, is_demo)
  values (
    new.id, v_gender,
    case when m ->> 'orientation' in ('heterosexual','gay','lesbian','bisexual','pansexual','queer','asexual','other')
         then (m ->> 'orientation')::public.sexual_orientation end,
    coalesce((select array_agg(x::public.gender_identity) from jsonb_array_elements_text(coalesce(m -> 'interested_in', '[]')) x
              where x in ('woman','man','trans_woman','trans_man','nonbinary','other')), '{}'),
    coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(m -> 'looking_for', '[]')) x
              where x in ('relationship','dating','casual','friendship','social_events','travel_companion')), '{}'),
    coalesce(nullif(trim(m ->> 'display_name'), ''), 'Usuario'),
    coalesce(nullif(m ->> 'country_code', ''), 'CO'),
    nullif(m ->> 'city_id', '')::bigint,
    'draft',
    coalesce((m ->> 'is_demo')::boolean, false)
  );

  insert into public.profile_private (user_id, birth_date, phone_e164, locale, terms_accepted_at)
  values (new.id, v_birth, new.phone, coalesce(nullif(m ->> 'locale', ''), 'es'),
          case when (m ->> 'terms_accepted')::boolean then now() end);

  insert into public.availability (user_id) values (new.id);
  insert into public.user_verifications (user_id, kind, status, verified_at)
  values (new.id, 'email', case when new.email_confirmed_at is not null then 'approved'::public.verification_status else 'pending' end, new.email_confirmed_at),
         (new.id, 'phone', case when new.phone_confirmed_at is not null then 'approved'::public.verification_status else 'pending' end, new.phone_confirmed_at);

  insert into public.credit_wallets (user_id) values (new.id);
  insert into public.referral_codes (code, user_id) values (upper(substr(replace(new.id::text, '-', ''), 1, 8)), new.id);
  if v_code is not null then
    select rc.user_id into v_referrer from public.referral_codes rc where rc.code = v_code;
    if v_referrer is not null and v_referrer <> new.id then
      insert into public.referrals (referrer_id, referred_id, code) values (v_referrer, new.id, v_code);
    end if;
  end if;
  return new;
end $$;

drop type public.user_gender;

-- La persona puede actualizar su identidad de género; no su estado ni la moderación.
create or replace function private.guard_profile_update() returns trigger
language plpgsql set search_path = pg_catalog, extensions as $$
begin
  if private.is_client_request() then
    if new.id <> old.id or new.status <> old.status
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

-- ---------------------------------------------------------------- visibilidad
create or replace function private.can_view_profile(p_viewer uuid, p_target uuid) returns boolean
language plpgsql stable security definer set search_path = pg_catalog, extensions as $$
declare t record; v_hidden boolean;
begin
  if p_viewer is not null and p_viewer = p_target then return true; end if;
  if p_viewer is not null and private.has_any_role(p_viewer, array['moderator','admin','superadmin']::public.app_role[]) then
    return true;
  end if;
  select id, status into t from public.profiles where id = p_target;
  if not found or t.status <> 'approved' then return false; end if;
  if p_viewer is not null and private.is_blocked_between(p_viewer, p_target) then return false; end if;
  if p_viewer is not null and exists (select 1 from public.profiles where id = p_viewer and status in ('suspended','banned')) then
    return false;
  end if;
  select a.status = 'hidden' into v_hidden from public.availability a where a.user_id = p_target;
  if coalesce(v_hidden, false) then
    return p_viewer is not null and private.have_connection(p_viewer, p_target);
  end if;
  if p_viewer is null then
    return coalesce((private.setting('guest_browsing') ->> 'enabled')::boolean, false);
  end if;
  return true;
end $$;

-- ---------------------------------------------------------------- perfil y disponibilidad
create or replace function public.submit_profile_for_review() returns public.profile_status
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid(); p record;
begin
  select * into p from public.profiles where id = v_uid for update;
  if p.status not in ('draft', 'rejected') then return p.status; end if;
  if not exists (select 1 from public.profile_photos where user_id = v_uid and is_primary) then
    raise exception 'primary_photo_required' using errcode = '22023';
  end if;
  update public.profiles set status = 'pending_review' where id = v_uid;
  return 'pending_review';
end $$;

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
  update public.availability set
    status = p_status,
    visible_in_search = coalesce(p_visible_in_search, case when p_status in ('available_now','available_soon') then true else visible_in_search end),
    allow_location_updates = coalesce(p_allow_location_updates, allow_location_updates),
    available_until = p_available_until,
    status_changed_at = now()
  where user_id = v_uid returning * into r;

  if r.status in ('unavailable', 'hidden') or not r.visible_in_search then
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

-- ---------------------------------------------------------------- búsqueda con filtros
drop function public.search_nearby_profiles(integer, integer, integer, text[], text[], boolean, integer);
create function public.search_nearby_profiles(
  p_radius_km integer default 10,
  p_min_age integer default 18,
  p_max_age integer default 99,
  p_languages text[] default null,
  p_interest_slugs text[] default null,
  p_only_available_now boolean default false,
  p_limit integer default 50,
  p_genders public.gender_identity[] default null,          -- null = según "a quién quiero conocer" de mi perfil
  p_looking_for text[] default null,                        -- pareja, citas, casual, amistad…
  p_orientations public.sexual_orientation[] default null,
  p_mutual boolean default true)                            -- solo personas a las que también les intereso
returns table (
  profile_id uuid, display_name text, age integer, city_name text, primary_photo_path text,
  availability public.availability_status, distance_km integer, display_lat double precision,
  display_lng double precision, is_favorite boolean, is_boosted boolean,
  gender public.gender_identity, looking_for text[])
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  cfg jsonb := coalesce(private.setting('search'), '{}'::jsonb);
  v_origin extensions.geography;
  v_ttl integer := coalesce((cfg ->> 'available_now_ttl_hours')::integer, 8);
  me record;
  v_genders public.gender_identity[];
begin
  if not (to_jsonb(p_radius_km) <@ coalesce(cfg -> 'allowed_radii_km', '[5,10,25,50,100]'::jsonb)) then
    raise exception 'invalid_radius' using errcode = '22023';
  end if;
  perform private.consume_rate_limit(v_uid, 'search', coalesce((cfg ->> 'searches_per_hour')::integer, 60), 3600);

  select private.cell_center(private.public_cell(l.position)) into v_origin
  from public.locations_private l where l.user_id = v_uid;
  if v_origin is null then raise exception 'location_required' using errcode = '22023'; end if;

  select p.gender, p.interested_in into me from public.profiles p where p.id = v_uid;
  v_genders := coalesce(nullif(p_genders, '{}'), nullif(me.interested_in, '{}'));

  return query
  select p.id, p.display_name, private.age_of(p.id), c.name,
         (select ph.storage_path from public.profile_photos ph
           where ph.user_id = p.id and ph.is_primary and ph.moderation_status = 'approved'),
         a.status,
         private.bucket_distance_km(extensions.st_distance(v_origin, private.cell_center(a.public_cell))),
         extensions.st_y(a.public_point::extensions.geometry),
         extensions.st_x(a.public_point::extensions.geometry),
         exists (select 1 from public.favorites f where f.user_id = v_uid and f.target_id = p.id),
         exists (select 1 from public.profile_boosts b where b.user_id = p.id and now() between b.starts_at and b.ends_at),
         p.gender, p.looking_for
  from public.availability a
  join public.profiles p on p.id = a.user_id
  left join public.cities c on c.id = p.city_id
  where p.status = 'approved' and p.id <> v_uid
    and a.visible_in_search and a.public_cell is not null
    and (a.status = 'available_soon' or (a.status = 'available_now' and a.location_updated_at > now() - make_interval(hours => v_ttl)))
    and (not p_only_available_now or a.status = 'available_now')
    and (a.available_until is null or a.available_until > now())
    and extensions.st_dwithin(v_origin, private.cell_center(a.public_cell), p_radius_km * 1000.0)
    and not private.is_blocked_between(v_uid, p.id)
    and private.age_of(p.id) between greatest(p_min_age, 18) and least(p_max_age, 99)
    and (v_genders is null or p.gender = any(v_genders))
    and (not p_mutual or cardinality(p.interested_in) = 0 or me.gender = any(p.interested_in))
    and (p_looking_for is null or cardinality(p_looking_for) = 0 or p.looking_for && p_looking_for)
    and (p_orientations is null or cardinality(p_orientations) = 0 or p.orientation = any(p_orientations))
    and (p_languages is null or p.languages && p_languages)
    and (p_interest_slugs is null or exists (
          select 1 from public.profile_interests pi join public.interests i on i.id = pi.interest_id
          where pi.user_id = p.id and i.slug = any(p_interest_slugs)))
  order by 11 desc, 7 asc, p.last_active_at desc nulls last
  limit least(greatest(p_limit, 1), coalesce((cfg ->> 'max_results')::integer, 50));
end $$;
revoke execute on function public.search_nearby_profiles(integer, integer, integer, text[], text[], boolean, integer,
  public.gender_identity[], text[], public.sexual_orientation[], boolean) from public, anon;
grant execute on function public.search_nearby_profiles(integer, integer, integer, text[], text[], boolean, integer,
  public.gender_identity[], text[], public.sexual_orientation[], boolean) to authenticated;

drop function public.search_profiles_in_city(bigint, integer);
create function public.search_profiles_in_city(
  p_city_id bigint,
  p_limit integer default 30,
  p_genders public.gender_identity[] default null,
  p_looking_for text[] default null,
  p_orientations public.sexual_orientation[] default null,
  p_mutual boolean default true)
returns table (profile_id uuid, display_name text, age integer, city_name text, primary_photo_path text,
               availability public.availability_status, gender public.gender_identity, looking_for text[])
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := auth.uid();
  me record;
  v_genders public.gender_identity[];
begin
  if v_uid is null and not coalesce((private.setting('guest_browsing') ->> 'enabled')::boolean, false) then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_uid is not null then
    perform private.consume_rate_limit(v_uid, 'search', private.setting_int('search', 'searches_per_hour', 60), 3600);
    select p.gender, p.interested_in into me from public.profiles p where p.id = v_uid;
  end if;
  v_genders := coalesce(nullif(p_genders, '{}'), nullif(me.interested_in, '{}'));
  return query
  select p.id, p.display_name, private.age_of(p.id), c.name,
         (select ph.storage_path from public.profile_photos ph
           where ph.user_id = p.id and ph.is_primary and ph.moderation_status = 'approved'),
         a.status, p.gender, p.looking_for
  from public.profiles p
  join public.availability a on a.user_id = p.id
  join public.cities c on c.id = p.city_id
  where p.city_id = p_city_id and p.status = 'approved'
    and a.status <> 'hidden' and a.visible_in_search
    and (v_uid is null or (p.id <> v_uid and not private.is_blocked_between(v_uid, p.id)))
    and (v_genders is null or p.gender = any(v_genders))
    and (v_uid is null or not p_mutual or cardinality(p.interested_in) = 0 or me.gender = any(p.interested_in))
    and (p_looking_for is null or cardinality(p_looking_for) = 0 or p.looking_for && p_looking_for)
    and (p_orientations is null or cardinality(p_orientations) = 0 or p.orientation = any(p_orientations))
  order by (a.status = 'available_now') desc, p.last_active_at desc nulls last
  limit least(greatest(p_limit, 1), 50);
end $$;
revoke execute on function public.search_profiles_in_city(bigint, integer, public.gender_identity[], text[], public.sexual_orientation[], boolean) from public;
grant execute on function public.search_profiles_in_city(bigint, integer, public.gender_identity[], text[], public.sexual_orientation[], boolean) to anon, authenticated;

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
    'id', p.id, 'gender', p.gender, 'orientation', p.orientation, 'pronouns', p.pronouns,
    'interested_in', p.interested_in, 'display_name', p.display_name,
    'bio', case when p.bio_moderation = 'approved' or p.id = v_uid then p.bio end,
    'age', private.age_of(p.id), 'city', p.city_name, 'languages', p.languages, 'looking_for', p.looking_for,
    'last_active_at', case when p.last_active_at > now() - interval '15 minutes' then 'online'
                           when p.last_active_at > now() - interval '1 day' then 'today' else 'earlier' end,
    'availability', (select a.status from public.availability a where a.user_id = p.id),
    'photos', coalesce((select jsonb_agg(ph.storage_path order by ph.is_primary desc, ph.position)
                        from public.profile_photos ph
                        where ph.user_id = p.id and (ph.moderation_status = 'approved' or p.id = v_uid)), '[]'::jsonb),
    'interests', coalesce((select jsonb_agg(i.slug) from public.profile_interests pi
                           join public.interests i on i.id = pi.interest_id where pi.user_id = p.id), '[]'::jsonb),
    'is_favorite', exists (select 1 from public.favorites f where f.user_id = v_uid and f.target_id = p.id)
  );
end $$;

-- ---------------------------------------------------------------- solicitudes entre cualquier persona
create or replace function public.send_contact_request(p_recipient uuid, p_message text default null)
returns uuid language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  v_need_phone boolean := coalesce((private.setting('messaging') ->> 'require_phone_verification')::boolean, true);
  r record;
  v_id uuid;
begin
  if v_need_phone and not private.is_phone_verified(v_uid) then
    raise exception 'phone_verification_required' using errcode = '42501';
  end if;
  if (select status from public.profiles where id = v_uid) <> 'approved' then
    raise exception 'profile_not_approved' using errcode = '42501';
  end if;
  select p.id, p.status, p.accepts_requests_from into r from public.profiles p where p.id = p_recipient;
  if not found or r.status <> 'approved' or p_recipient = v_uid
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
  if exists (select 1 from public.contact_requests where sender_id = p_recipient and recipient_id = v_uid and status = 'pending') then
    raise exception 'request_already_received' using errcode = '23505';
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

-- ---------------------------------------------------------------- aprobación y créditos
create or replace function private.on_profile_approved() returns trigger
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  cfg jsonb := coalesce(private.setting('credits'), '{}'::jsonb);
  v_given integer;
  r record;
  v_verified integer;
  ms jsonb;
begin
  if new.status <> 'approved' or old.status = 'approved' or new.is_demo then
    return new;
  end if;
  select count(*) into v_given from public.credit_transactions where kind = 'welcome_bonus';
  if v_given < coalesce((cfg ->> 'welcome_bonus_limit')::integer, 100) then
    perform private.grant_credits(new.id, coalesce((cfg ->> 'welcome_bonus_amount')::integer, 500),
      'welcome_bonus', 'Bono de bienvenida: primeras personas verificadas', 'welcome');
  end if;
  for r in update public.referrals set status = 'verified', verified_at = now()
           where referred_id = new.id and status = 'pending' returning * loop
    perform private.grant_credits(r.referrer_id, coalesce((cfg ->> 'referral_reward')::integer, 100),
      'referral_reward', 'Invitación verificada', r.id::text);
    select count(*) into v_verified from public.referrals where referrer_id = r.referrer_id and status = 'verified';
    for ms in select * from jsonb_array_elements(coalesce(cfg -> 'milestones', '[]'::jsonb)) loop
      if v_verified >= (ms ->> 'count')::integer then
        perform private.grant_credits(r.referrer_id, (ms ->> 'amount')::integer, 'referral_milestone',
          format('Hito de %s invitaciones verificadas', ms ->> 'count'), 'milestone_' || (ms ->> 'count'));
      end if;
    end loop;
    perform private.notify(r.referrer_id, 'referral_verified', jsonb_build_object('referral_id', r.id));
  end loop;
  return new;
end $$;

create or replace function public.admin_set_profile_status(p_user uuid, p_status public.profile_status, p_notes text default null)
returns void language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_actor uuid := private.require_staff();
  v_old public.profile_status;
  v_need_id boolean := coalesce((private.setting('verification') ->> 'require_identity_for_approval')::boolean, false);
begin
  if p_status in ('banned') and not private.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select status into v_old from public.profiles where id = p_user for update;
  if not found then raise exception 'profile_not_found' using errcode = 'P0002'; end if;
  if p_status = 'approved' and v_need_id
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

create or replace function public.admin_dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, extensions as $$
begin
  perform private.require_staff();
  return jsonb_build_object(
    'users_total', (select count(*) from public.profiles where not is_demo),
    'approved', (select count(*) from public.profiles where status = 'approved' and not is_demo),
    'pending_review', (select count(*) from public.profiles where status = 'pending_review'),
    'active_24h', (select count(*) from public.profiles where last_active_at > now() - interval '24 hours'),
    'new_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days' and not is_demo),
    'by_gender', coalesce((select jsonb_object_agg(gender, n) from (
        select gender::text, count(*) n from public.profiles where not is_demo group by 1) s), '{}'::jsonb),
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

-- ---------------------------------------------------------------- datos existentes y configuración
insert into public.credit_wallets (user_id) select id from public.profiles on conflict do nothing;
insert into public.referral_codes (code, user_id)
  select upper(substr(replace(p.id::text, '-', ''), 1, 8)), p.id from public.profiles p
  where not exists (select 1 from public.referral_codes rc where rc.user_id = p.id)
on conflict do nothing;
insert into public.availability (user_id) select id from public.profiles on conflict do nothing;

insert into public.app_settings (key, value, is_public, description) values
  ('verification', '{"require_identity_for_approval": false}', false,
   'Si es true, solo se aprueban perfiles con verificación de identidad aprobada (requiere proveedor de identidad).')
on conflict (key) do nothing;
update public.app_settings set value = value || '{"require_phone_verification": false}'::jsonb
where key = 'messaging' and not (value ? 'require_phone_verification');
