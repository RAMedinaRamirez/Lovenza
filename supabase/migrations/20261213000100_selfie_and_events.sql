-- Lovenza · Migración 2026-12-13: verificación con selfie, eventos y planes por ciudad.
-- Los eventos son encuentros sociales gratuitos en lugares públicos (café, cultura, deporte…):
-- no admiten precios, anuncios de servicios ni ofertas comerciales y pasan revisión del equipo.

-- ================================================================ VERIFICACIÓN CON SELFIE
alter table public.profiles add column if not exists selfie_verified_at timestamptz;

create table public.selfie_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  pose text not null,
  storage_path text,
  status public.verification_status not null default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  submitted_at timestamptz
);
create index selfie_verifications_queue_idx on public.selfie_verifications(status, submitted_at);
create index selfie_verifications_user_idx on public.selfie_verifications(user_id, created_at desc);
alter table public.selfie_verifications enable row level security;
create policy selfie_read_own_or_staff on public.selfie_verifications for select to authenticated
  using (user_id = auth.uid() or private.is_staff());
grant select on public.selfie_verifications to authenticated;
grant select, insert, update, delete on public.selfie_verifications to service_role;

-- El estado de verificado solo lo cambia el equipo (vía RPC).
create or replace function private.guard_profile_update() returns trigger
language plpgsql set search_path = pg_catalog, extensions as $$
begin
  if private.is_client_request() then
    if new.id <> old.id or new.status <> old.status
       or new.is_demo <> old.is_demo or new.bio_moderation <> old.bio_moderation
       or new.last_active_at is distinct from old.last_active_at
       or new.selfie_verified_at is distinct from old.selfie_verified_at then
      raise exception 'forbidden_field_change' using errcode = '42501';
    end if;
    if new.bio is distinct from old.bio then
      new.bio_moderation := 'pending';
    end if;
  end if;
  return new;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('selfies', 'selfies', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "selfies: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'selfies' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "selfies: read own or staff" on storage.objects for select to authenticated
  using (bucket_id = 'selfies' and ((storage.foldername(name))[1] = auth.uid()::text or private.is_staff()));

-- Paso 1: el servidor elige un gesto al azar (evita fotos viejas o de otra persona).
create or replace function public.request_selfie_pose() returns jsonb
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  v_poses text[] := array[
    'Mano abierta junto a tu cara', 'Pulgar arriba junto a tu mejilla', 'Dos dedos en V junto a tu ojo',
    'Toca tu oreja con la mano derecha', 'Señala tu barbilla con el dedo índice', 'Mano sobre la frente, como saludo'];
  v_pose text := v_poses[1 + floor(random() * array_length(v_poses, 1))::int];
  v_id uuid;
begin
  perform private.consume_rate_limit(v_uid, 'selfie', 6, 86400);
  delete from public.selfie_verifications where user_id = v_uid and status = 'pending' and storage_path is null;
  insert into public.selfie_verifications (user_id, pose) values (v_uid, v_pose) returning id into v_id;
  return jsonb_build_object('id', v_id, 'pose', v_pose);
end $$;

-- Paso 2: la persona sube la selfie a su carpeta y la envía a revisión.
create or replace function public.submit_selfie(p_id uuid, p_path text) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid();
begin
  if p_path is null or split_part(p_path, '/', 1) <> v_uid::text or p_path like '%..%' then
    raise exception 'invalid_storage_path' using errcode = '22023';
  end if;
  update public.selfie_verifications set storage_path = p_path, submitted_at = now()
  where id = p_id and user_id = v_uid and status = 'pending' and storage_path is null
    and created_at > now() - interval '30 minutes';
  if not found then raise exception 'request_not_found' using errcode = 'P0002'; end if;
end $$;

create or replace function public.admin_review_selfie(p_id uuid, p_approve boolean, p_notes text default null) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff(); v_user uuid;
begin
  update public.selfie_verifications
  set status = case when p_approve then 'approved'::public.verification_status else 'rejected'::public.verification_status end,
      reviewed_by = v_actor, reviewed_at = now(), notes = nullif(trim(p_notes), '')
  where id = p_id and status = 'pending' and storage_path is not null
  returning user_id into v_user;
  if v_user is null then raise exception 'request_not_found' using errcode = 'P0002'; end if;
  update public.profiles set selfie_verified_at = case when p_approve then now() end where id = v_user;
  insert into public.moderation_events (target_type, target_id, action, moderator_id, notes)
  values ('profile', v_user::text, case when p_approve then 'selfie_approved' else 'selfie_rejected' end, v_actor, p_notes);
  perform private.audit(case when p_approve then 'selfie.approve' else 'selfie.reject' end, 'profile', v_user::text, '{}');
  perform private.notify(v_user, case when p_approve then 'selfie_approved' else 'selfie_rejected' end, '{}');
end $$;

-- ================================================================ EVENTOS Y PLANES
create table public.events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  city_id bigint not null references public.cities(id),
  title text not null check (char_length(title) between 4 and 80),
  description text check (char_length(description) <= 1000),
  category text not null check (category in ('coffee', 'culture', 'sports', 'music', 'food', 'outdoors', 'games', 'languages')),
  venue text not null check (char_length(venue) between 3 and 120),     -- lugar público, sin dirección de domicilio
  starts_at timestamptz not null,
  ends_at timestamptz,
  capacity integer check (capacity between 2 and 200),
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected', 'cancelled')),
  moderated_by uuid references auth.users(id) on delete set null,
  moderated_at timestamptz,
  moderation_notes text,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index events_city_idx on public.events(city_id, status, starts_at);
create index events_queue_idx on public.events(status, created_at);

create table public.event_attendees (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index event_attendees_user_idx on public.event_attendees(user_id);

alter table public.events enable row level security;
alter table public.event_attendees enable row level security;
create policy events_read on public.events for select to authenticated
  using (status = 'published' or creator_id = auth.uid() or private.is_staff());
create policy event_attendees_read on public.event_attendees for select to authenticated
  using (user_id = auth.uid() or private.is_staff()
         or exists (select 1 from public.events e where e.id = event_id and e.creator_id = auth.uid()));
grant select on public.events, public.event_attendees to authenticated;
grant select, insert, update, delete on public.events, public.event_attendees to service_role;

alter table public.reports add column if not exists event_id uuid references public.events(id) on delete set null;

create or replace function public.create_event(
  p_city_id bigint, p_title text, p_description text, p_category text, p_venue text,
  p_starts_at timestamptz, p_ends_at timestamptz default null, p_capacity integer default null)
returns uuid language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare
  v_uid uuid := private.require_uid();
  v_id uuid;
  v_auto boolean := coalesce((private.setting('events') ->> 'auto_publish')::boolean, false);
begin
  if (select status from public.profiles where id = v_uid) <> 'approved' then
    raise exception 'profile_not_approved' using errcode = '42501';
  end if;
  if p_starts_at < now() + interval '30 minutes' or p_starts_at > now() + interval '60 days' then
    raise exception 'invalid_event_date' using errcode = '22023';
  end if;
  perform private.consume_rate_limit(v_uid, 'create_event', 5, 86400);
  insert into public.events (creator_id, city_id, title, description, category, venue, starts_at, ends_at, capacity, status)
  values (v_uid, p_city_id, trim(p_title), nullif(trim(p_description), ''), p_category, trim(p_venue), p_starts_at, p_ends_at,
          p_capacity, case when v_auto then 'published' else 'pending' end)
  returning id into v_id;
  insert into public.event_attendees (event_id, user_id) values (v_id, v_uid);
  return v_id;
end $$;

create or replace function public.cancel_event(p_event uuid) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid();
begin
  update public.events set status = 'cancelled' where id = p_event and creator_id = v_uid and status in ('pending', 'published');
  if not found then raise exception 'event_not_found' using errcode = 'P0002'; end if;
end $$;

create or replace function public.join_event(p_event uuid) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid(); e record;
begin
  if (select status from public.profiles where id = v_uid) <> 'approved' then
    raise exception 'profile_not_approved' using errcode = '42501';
  end if;
  select * into e from public.events where id = p_event for update;
  if not found or e.status <> 'published' or e.starts_at < now() or private.is_blocked_between(v_uid, e.creator_id) then
    raise exception 'event_not_found' using errcode = 'P0002';
  end if;
  if e.capacity is not null and (select count(*) from public.event_attendees where event_id = p_event) >= e.capacity then
    raise exception 'event_full' using errcode = '22023';
  end if;
  insert into public.event_attendees (event_id, user_id) values (p_event, v_uid) on conflict do nothing;
end $$;

create or replace function public.leave_event(p_event uuid) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_uid uuid := private.require_uid();
begin
  if exists (select 1 from public.events where id = p_event and creator_id = v_uid) then
    raise exception 'forbidden' using errcode = '42501';  -- quien organiza cancela, no abandona
  end if;
  delete from public.event_attendees where event_id = p_event and user_id = v_uid;
end $$;

-- Listado por ciudad: próximos eventos publicados (y los propios pendientes), con cupos y si ya voy.
create or replace function public.list_events(p_city_id bigint, p_only_mine boolean default false)
returns table (id uuid, title text, description text, category text, venue text, starts_at timestamptz,
               ends_at timestamptz, capacity integer, status text, attendee_count integer, going boolean,
               is_mine boolean, creator_id uuid, creator_name text, city_name text)
language sql stable security definer set search_path = pg_catalog, extensions as $$
  select e.id, e.title, e.description, e.category, e.venue, e.starts_at, e.ends_at, e.capacity, e.status,
         (select count(*)::int from public.event_attendees a where a.event_id = e.id),
         exists (select 1 from public.event_attendees a where a.event_id = e.id and a.user_id = auth.uid()),
         e.creator_id = auth.uid(), e.creator_id, p.display_name, c.name
  from public.events e
  join public.profiles p on p.id = e.creator_id
  join public.cities c on c.id = e.city_id
  where auth.uid() is not null
    and (p_city_id is null or e.city_id = p_city_id)
    and (e.status = 'published' or e.creator_id = auth.uid())
    and e.starts_at > now() - interval '3 hours'
    and not private.is_blocked_between(auth.uid(), e.creator_id)
    and (not p_only_mine or e.creator_id = auth.uid()
         or exists (select 1 from public.event_attendees a where a.event_id = e.id and a.user_id = auth.uid()))
  order by e.starts_at
  limit 100
$$;

-- Asistentes visibles solo para quien también va (o organiza): nombre y foto, nunca datos privados.
create or replace function public.list_event_attendees(p_event uuid)
returns table (user_id uuid, display_name text, primary_photo_path text)
language plpgsql stable security definer set search_path = pg_catalog, extensions as $$
begin
  if not exists (select 1 from public.event_attendees ea where ea.event_id = p_event and ea.user_id = auth.uid())
     and not private.is_staff() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select p.id, p.display_name,
         (select ph.storage_path from public.profile_photos ph where ph.user_id = p.id and ph.is_primary and ph.moderation_status = 'approved')
  from public.event_attendees a join public.profiles p on p.id = a.user_id
  where a.event_id = p_event and p.status = 'approved' and not private.is_blocked_between(auth.uid(), p.id)
  order by a.created_at;
end $$;

create or replace function public.admin_moderate_event(p_event uuid, p_status text, p_notes text default null) returns void
language plpgsql security definer set search_path = pg_catalog, extensions as $$
declare v_actor uuid := private.require_staff(); v_creator uuid;
begin
  if p_status not in ('published', 'rejected', 'cancelled') then raise exception 'forbidden' using errcode = '22023'; end if;
  update public.events set status = p_status, moderated_by = v_actor, moderated_at = now(), moderation_notes = nullif(trim(p_notes), '')
  where id = p_event returning creator_id into v_creator;
  if v_creator is null then raise exception 'event_not_found' using errcode = 'P0002'; end if;
  perform private.audit('event.' || p_status, 'event', p_event::text, jsonb_build_object('notes', p_notes));
  perform private.notify(v_creator, 'event_' || p_status, jsonb_build_object('event_id', p_event));
end $$;

-- ================================================================ TARJETA DE PERFIL Y ESTADÍSTICAS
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
    'selfie_verified', p.selfie_verified_at is not null,
    'is_boosted', exists (select 1 from public.profile_boosts b where b.user_id = p.id and now() between b.starts_at and b.ends_at),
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
    'photos_pending', (select count(*) from public.profile_photos where moderation_status = 'pending'),
    'selfies_pending', (select count(*) from public.selfie_verifications where status = 'pending' and storage_path is not null),
    'events_pending', (select count(*) from public.events where status = 'pending'),
    'events_upcoming', (select count(*) from public.events where status = 'published' and starts_at > now())
  );
end $$;

-- ================================================================ PERMISOS Y AJUSTES
revoke execute on function public.request_selfie_pose(), public.submit_selfie(uuid, text),
  public.admin_review_selfie(uuid, boolean, text),
  public.create_event(bigint, text, text, text, text, timestamptz, timestamptz, integer),
  public.cancel_event(uuid), public.join_event(uuid), public.leave_event(uuid),
  public.list_events(bigint, boolean), public.list_event_attendees(uuid),
  public.admin_moderate_event(uuid, text, text) from public, anon;
grant execute on function public.request_selfie_pose(), public.submit_selfie(uuid, text),
  public.admin_review_selfie(uuid, boolean, text),
  public.create_event(bigint, text, text, text, text, timestamptz, timestamptz, integer),
  public.cancel_event(uuid), public.join_event(uuid), public.leave_event(uuid),
  public.list_events(bigint, boolean), public.list_event_attendees(uuid),
  public.admin_moderate_event(uuid, text, text) to authenticated;

insert into public.app_settings (key, value, is_public)
values ('events', '{"auto_publish": false}'::jsonb, false)
on conflict (key) do nothing;
