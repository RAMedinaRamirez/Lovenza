-- Lovenza · Migración 2026-12-14: "Buscar en esta zona" (como en los mapas).
-- Quien tiene sesión y perfil aprobado puede mover el mapa a otro barrio o ciudad y buscar allí.
-- Privacidad: el punto del mapa se ajusta al centro de su celda (~5 km) y la pertenencia al radio se calcula
-- con centros de celda, igual que la búsqueda cercana; por eso no revela nada más fino que la zona pública.
-- La distancia que se muestra es desde la propia zona de quien busca (o nada si no ha compartido ubicación).

create or replace function private.search_profiles_core(
  p_uid uuid,
  p_origin extensions.geography,
  p_dist_origin extensions.geography,
  p_radius_km integer,
  p_min_age integer,
  p_max_age integer,
  p_languages text[],
  p_interest_slugs text[],
  p_only_available_now boolean,
  p_limit integer,
  p_genders public.gender_identity[],
  p_looking_for text[],
  p_orientations public.sexual_orientation[],
  p_mutual boolean)
returns table (
  profile_id uuid, display_name text, age integer, city_name text, primary_photo_path text,
  availability public.availability_status, distance_km integer, display_lat double precision,
  display_lng double precision, is_favorite boolean, is_boosted boolean,
  gender public.gender_identity, looking_for text[])
language plpgsql stable security definer set search_path = pg_catalog, extensions as $$
declare
  cfg jsonb := coalesce(private.setting('search'), '{}'::jsonb);
  v_ttl integer := coalesce((cfg ->> 'available_now_ttl_hours')::integer, 8);
  me record;
  v_genders public.gender_identity[];
begin
  select p.gender, p.interested_in into me from public.profiles p where p.id = p_uid;
  v_genders := coalesce(nullif(p_genders, '{}'), nullif(me.interested_in, '{}'));
  return query
  select p.id, p.display_name, private.age_of(p.id), c.name,
         (select ph.storage_path from public.profile_photos ph
           where ph.user_id = p.id and ph.is_primary and ph.moderation_status = 'approved'),
         a.status,
         case when p_dist_origin is null then null else private.bucket_distance_km(extensions.st_distance(p_dist_origin, private.cell_center(a.public_cell))) end,
         extensions.st_y(a.public_point::extensions.geometry),
         extensions.st_x(a.public_point::extensions.geometry),
         exists (select 1 from public.favorites f where f.user_id = p_uid and f.target_id = p.id),
         exists (select 1 from public.profile_boosts b where b.user_id = p.id and now() between b.starts_at and b.ends_at),
         p.gender, p.looking_for
  from public.availability a
  join public.profiles p on p.id = a.user_id
  left join public.cities c on c.id = p.city_id
  where p.status = 'approved' and p.id <> p_uid
    and a.visible_in_search and a.public_cell is not null
    and (a.status = 'available_soon' or (a.status = 'available_now' and a.location_updated_at > now() - make_interval(hours => v_ttl)))
    and (not p_only_available_now or a.status = 'available_now')
    and (a.available_until is null or a.available_until > now())
    and extensions.st_dwithin(p_origin, private.cell_center(a.public_cell), p_radius_km * 1000.0)
    and not private.is_blocked_between(p_uid, p.id)
    and private.age_of(p.id) between greatest(p_min_age, 18) and least(p_max_age, 99)
    and (v_genders is null or p.gender = any(v_genders))
    and (not p_mutual or cardinality(p.interested_in) = 0 or me.gender = any(p.interested_in))
    and (p_looking_for is null or cardinality(p_looking_for) = 0 or p.looking_for && p_looking_for)
    and (p_orientations is null or cardinality(p_orientations) = 0 or p.orientation = any(p_orientations))
    and (p_languages is null or p.languages && p_languages)
    and (p_interest_slugs is null or exists (
          select 1 from public.profile_interests pi join public.interests i on i.id = pi.interest_id
          where pi.user_id = p.id and i.slug = any(p_interest_slugs)))
  order by 11 desc, extensions.st_distance(p_origin, private.cell_center(a.public_cell)) asc, p.last_active_at desc nulls last
  limit least(greatest(p_limit, 1), coalesce((cfg ->> 'max_results')::integer, 50));
end $$;

revoke all on function private.search_profiles_core from public;

create or replace function public.search_nearby_profiles(
  p_radius_km integer default 10,
  p_min_age integer default 18,
  p_max_age integer default 99,
  p_languages text[] default null,
  p_interest_slugs text[] default null,
  p_only_available_now boolean default false,
  p_limit integer default 50,
  p_genders public.gender_identity[] default null,
  p_looking_for text[] default null,
  p_orientations public.sexual_orientation[] default null,
  p_mutual boolean default true)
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
begin
  if not (to_jsonb(p_radius_km) <@ coalesce(cfg -> 'allowed_radii_km', '[5,10,25,50,100]'::jsonb)) then
    raise exception 'invalid_radius' using errcode = '22023';
  end if;
  perform private.consume_rate_limit(v_uid, 'search', coalesce((cfg ->> 'searches_per_hour')::integer, 60), 3600);
  select private.cell_center(private.public_cell(l.position)) into v_origin
  from public.locations_private l where l.user_id = v_uid;
  if v_origin is null then raise exception 'location_required' using errcode = '22023'; end if;
  return query select * from private.search_profiles_core(v_uid, v_origin, v_origin, p_radius_km, p_min_age, p_max_age, p_languages, p_interest_slugs, p_only_available_now, p_limit, p_genders, p_looking_for, p_orientations, p_mutual);
end $$;

create or replace function public.search_area_profiles(
  p_lat double precision,
  p_lng double precision,
  p_radius_km integer default 10,
  p_min_age integer default 18,
  p_max_age integer default 99,
  p_languages text[] default null,
  p_interest_slugs text[] default null,
  p_only_available_now boolean default false,
  p_limit integer default 50,
  p_genders public.gender_identity[] default null,
  p_looking_for text[] default null,
  p_orientations public.sexual_orientation[] default null,
  p_mutual boolean default true)
returns table (
  profile_id uuid, display_name text, age integer, city_name text, primary_photo_path text,
  availability public.availability_status, distance_km integer, display_lat double precision,
  display_lng double precision, is_favorite boolean, is_boosted boolean,
  gender public.gender_identity, looking_for text[])
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  cfg jsonb := coalesce(private.setting('search'), '{}'::jsonb);
  v_area extensions.geography;
  v_mine extensions.geography;
begin
  if (select status from public.profiles where id = v_uid) <> 'approved' then
    raise exception 'profile_not_approved' using errcode = '42501';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'invalid_coordinates' using errcode = '22023';
  end if;
  if not (to_jsonb(p_radius_km) <@ coalesce(cfg -> 'allowed_radii_km', '[5,10,25,50,100]'::jsonb)) then
    raise exception 'invalid_radius' using errcode = '22023';
  end if;
  perform private.consume_rate_limit(v_uid, 'search', coalesce((cfg ->> 'searches_per_hour')::integer, 60), 3600);
  v_area := private.cell_center(private.public_cell(
    extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography));
  select private.cell_center(private.public_cell(l.position)) into v_mine
  from public.locations_private l where l.user_id = v_uid;
  return query select * from private.search_profiles_core(v_uid, v_area, v_mine, p_radius_km, p_min_age, p_max_age, p_languages, p_interest_slugs, p_only_available_now, p_limit, p_genders, p_looking_for, p_orientations, p_mutual);
end $$;

revoke execute on function public.search_area_profiles(double precision, double precision, integer, integer, integer, text[], text[],
  boolean, integer, public.gender_identity[], text[], public.sexual_orientation[], boolean) from public, anon;
grant execute on function public.search_area_profiles(double precision, double precision, integer, integer, integer, text[], text[],
  boolean, integer, public.gender_identity[], text[], public.sexual_orientation[], boolean) to authenticated;
