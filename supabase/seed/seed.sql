-- ============================================================================
-- DATOS DE DEMOSTRACIÓN · Lovenza (Colombia)
-- Todos los perfiles llevan is_demo = true y correos @demo.lovenza.invalid.
-- Contraseña de todas las cuentas demo: LovenzaDemo2026
-- NO ejecutar en producción.
-- ============================================================================
do $$
declare
  d record;
  v_id uuid;
  v_pos extensions.geography;
  v_cell text;
begin
  for d in select * from (values
    ('valentina', 'Valentina', 'woman',       '1996-03-14', 'Bogotá',    4.6533, -74.0602, 'available_now',  'Me encanta el café de especialidad y bailar salsa los viernes.', array['es','en'], array['coffee','salsa','travel'], 1, 'heterosexual', array['man'], array['dating','relationship']),
    ('camila',    'Camila',    'woman',       '1993-08-02', 'Bogotá',    4.7012, -74.0425, 'available_soon', 'Arquitecta, amante del cine y de las caminatas por los cerros.', array['es'],      array['cinema','nature','art'], 2, 'bisexual', array[]::text[], array['dating','friendship']),
    ('mariana',   'Mariana',   'woman',       '1999-11-21', 'Bogotá',    4.6097, -74.0817, 'available_now',  'Estudiante de idiomas. Busco amistades para practicar inglés.', array['es','en','pt'], array['languages','music','reading'], 3, 'lesbian', array['woman','trans_woman','nonbinary'], array['friendship','relationship']),
    ('isabella',  'Isabella',  'woman',       '1991-01-30', 'Medellín',  6.2088, -75.5672, 'available_now',  'Paisa de corazón, foodie y fanática del gimnasio.', array['es'], array['food','fitness','nightlife'], 4, 'heterosexual', array['man'], array['casual','dating']),
    ('daniela',   'Daniela',   'woman',       '1995-06-09', 'Medellín',  6.2518, -75.5636, 'available_soon', 'Diseñadora. Planes tranquilos, museos y buena conversación.', array['es','en'], array['art','coffee','cinema'], 5, 'pansexual', array[]::text[], array['relationship']),
    ('sofia',     'Sofía',     'woman',       '1997-04-17', 'Cartagena', 10.4236, -75.5480, 'available_now', 'Amo el mar, los atardeceres y la música en vivo.', array['es','en'], array['beach','music','dancing'], 6, 'heterosexual', array['man'], array['dating']),
    ('andres',    'Andrés',    'man',         '1990-09-12', 'Bogotá',    4.6680, -74.0530, 'available_now',  'Fotógrafo de viajes. Buen café y mejor conversación.', array['es','en'], array['coffee','travel'], 7, 'heterosexual', array['woman','trans_woman'], array['dating','relationship']),
    ('santiago',  'Santiago',  'man',         '1994-02-25', 'Medellín',  6.2300, -75.5800, 'available_soon', 'Entreno temprano, cocino tarde.', array['es'], array['fitness','food'], 8, 'heterosexual', array['woman'], array['casual','dating']),
    ('alejo',     'Alejo',     'man',         '1992-12-03', 'Bogotá',    4.6620, -74.0480, 'available_now',  'Músico. Me gustan los planes improvisados y los vinilos.', array['es','en'], array['music','nightlife','cinema'], 11, 'gay', array['man','trans_man'], array['dating','casual']),
    ('sam',       'Sam',       'nonbinary',   '1998-05-22', 'Bogotá',    4.6450, -74.0650, 'available_now',  'Ilustradore y fan del cine de autor. Pronombres elle.', array['es','en'], array['art','cinema','reading'], 12, 'pansexual', array[]::text[], array['friendship','dating']),
    ('luciana',   'Luciana',   'trans_woman', '1995-10-08', 'Bogotá',    4.6800, -74.0560, 'available_soon', 'Abogada, bailarina de salsa y lectora compulsiva.', array['es','en'], array['salsa','reading','travel'], 13, 'heterosexual', array['man'], array['relationship','dating'])
  ) as t(slug, name, gender, birth, city, lat, lng, avail, bio, langs, interests, idx, orient, wants, lfor)
  loop
    -- Idempotente: si la cuenta demo ya existe, solo se actualizan sus datos de perfil y disponibilidad.
    select id into v_id from auth.users where email = 'demo.' || d.slug || '@demo.lovenza.invalid';
    if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, phone, raw_app_meta_data,
                            raw_user_meta_data, email_confirmed_at, phone_confirmed_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change, created_at, updated_at)
    values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            'demo.' || d.slug || '@demo.lovenza.invalid',
            extensions.crypt('LovenzaDemo2026', extensions.gen_salt('bf')),
            '+5730000000' || lpad(d.idx::text, 2, '0'),
            '{"provider": "email", "providers": ["email"]}'::jsonb,
            jsonb_build_object('gender', d.gender, 'display_name', d.name, 'birth_date', d.birth,
                               'country_code', 'CO', 'city_id', (select id from public.cities where name = d.city),
                               'is_demo', true, 'terms_accepted', true),
            now(), now(), '', '', '', '', now(), now());
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', 'demo.' || d.slug || '@demo.lovenza.invalid',
            'email_verified', true), 'email', now(), now(), now());
    end if;

    update public.profiles set bio = d.bio, bio_moderation = 'approved', languages = d.langs,
           looking_for = d.lfor, orientation = d.orient::public.sexual_orientation,
           interested_in = d.wants::public.gender_identity[], pronouns = case when d.slug = 'sam' then 'elle' end,
           status = 'approved', last_active_at = now()
    where id = v_id;
    insert into public.profile_interests (user_id, interest_id)
    select v_id, i.id from public.interests i where i.slug = any(d.interests)
    on conflict do nothing;

    v_pos := extensions.st_setsrid(extensions.st_makepoint(d.lng, d.lat), 4326)::extensions.geography;
    insert into public.locations_private (user_id, position, accuracy_m) values (v_id, v_pos, 50)
    on conflict (user_id) do nothing;

    if d.avail is not null then
      v_cell := private.public_cell(v_pos);
      update public.availability set status = d.avail::public.availability_status, visible_in_search = true,
             allow_location_updates = true, public_cell = v_cell, public_point = private.display_point(v_cell, v_id),
             location_updated_at = now()
      where user_id = v_id;
    end if;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Paso 3: cuenta de administración demo y un perfil pendiente de revisión.
--   demo.admin@demo.lovenza.invalid  (rol admin; perfil oculto: hombre sin conexiones)
--   demo.laura@demo.lovenza.invalid  (mujer en Bogotá, pendiente de aprobación)
-- ----------------------------------------------------------------------------
do $$
declare
  d record;
  v_id uuid;
begin
  for d in select * from (values
    ('admin', 'Equipo Lovenza', 'man',   '1985-05-05', 'Bogotá', 'pending_review'),
    ('laura', 'Laura',          'woman', '1998-07-19', 'Bogotá', 'pending_review')
  ) as t(slug, name, gender, birth, city, final_status)
  loop
    select id into v_id from auth.users where email = 'demo.' || d.slug || '@demo.lovenza.invalid';
    if v_id is null then
      v_id := gen_random_uuid();
      insert into auth.users (id, instance_id, aud, role, email, encrypted_password, raw_app_meta_data,
                              raw_user_meta_data, email_confirmed_at,
                              confirmation_token, recovery_token, email_change_token_new, email_change, created_at, updated_at)
      values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
              'demo.' || d.slug || '@demo.lovenza.invalid',
              extensions.crypt('LovenzaDemo2026', extensions.gen_salt('bf')),
              '{"provider": "email", "providers": ["email"]}'::jsonb,
              jsonb_build_object('gender', d.gender, 'display_name', d.name, 'birth_date', d.birth,
                                 'country_code', 'CO', 'city_id', (select id from public.cities where name = d.city),
                                 'is_demo', true, 'terms_accepted', true),
              now(), '', '', '', '', now(), now());
      insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', 'demo.' || d.slug || '@demo.lovenza.invalid',
              'email_verified', true), 'email', now(), now(), now());
    end if;

    if d.slug = 'admin' then
      update public.profiles set status = 'approved', bio_moderation = 'approved' where id = v_id and status <> 'approved';
      insert into public.user_roles (user_id, role) values (v_id, 'admin') on conflict do nothing;
    else
      update public.profiles set status = 'pending_review',
             bio = 'Fotógrafa y amante de los perros. Recién llegada a Bogotá.', bio_moderation = 'pending'
      where id = v_id and status = 'draft';
    end if;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Funciones nuevas (2026-12-13): selfies verificadas, perfiles destacados y eventos demo.
-- Idempotente: se puede volver a ejecutar sin duplicar datos.
-- ----------------------------------------------------------------------------
do $$
declare
  u record;
  v_ev uuid;
  e record;
begin
  -- Selfie verificada para varios perfiles demo.
  update public.profiles p set selfie_verified_at = coalesce(p.selfie_verified_at, now())
  from auth.users au
  where au.id = p.id and au.email in ('demo.valentina@demo.lovenza.invalid', 'demo.sam@demo.lovenza.invalid',
    'demo.andres@demo.lovenza.invalid', 'demo.mariana@demo.lovenza.invalid', 'demo.luciana@demo.lovenza.invalid');

  -- Perfiles destacados (renovados por 30 días cada vez que se ejecuta).
  for u in select au.id from auth.users au
           where au.email in ('demo.camila@demo.lovenza.invalid', 'demo.sam@demo.lovenza.invalid', 'demo.isabella@demo.lovenza.invalid')
  loop
    if not exists (select 1 from public.profile_boosts b where b.user_id = u.id and b.ends_at > now() + interval '1 day') then
      insert into public.profile_boosts (user_id, ends_at, credits_spent) values (u.id, now() + interval '30 days', 50);
    end if;
  end loop;

  -- Eventos y planes demo (encuentros gratuitos en lugares públicos).
  for e in select * from (values
    ('valentina', 'Bogotá',   'Café y conversación en Usaquén', 'Un café tranquilo para conocer gente nueva. Cada quien paga lo suyo.', 'coffee', 'Parque de Usaquén, costado norte', 2, 12, 16),
    ('sam',       'Bogotá',   'Cine de autor y charla después', 'Vemos la película de la Cinemateca y luego comentamos en la plazoleta.', 'culture', 'Cinemateca de Bogotá', 4, 10, 19),
    ('andres',    'Bogotá',   'Caminata a la Quebrada La Vieja', 'Subida suave de mañana. Trae agua y zapatos cómodos.', 'outdoors', 'Entrada Quebrada La Vieja, Av. Circunvalar', 6, 15, 7),
    ('mariana',   'Bogotá',   'Intercambio de idiomas', 'Español, inglés y portugués en mesas por idioma.', 'languages', 'Biblioteca Virgilio Barco, cafetería', 3, 20, 17),
    ('isabella',  'Medellín', 'Salsa en el parque', 'Clase abierta para principiantes y luego bailamos.', 'music', 'Parque Lleras, tarima central', 5, 30, 20),
    ('santiago',  'Medellín', 'Ruta gastronómica por Laureles', 'Probamos arepas y postres en tres sitios del barrio.', 'food', 'Primer Parque de Laureles', 8, 8, 13)
  ) as t(slug, city, title, descr, cat, venue, in_days, cap, hr)
  loop
    select au.id into u from auth.users au where au.email = 'demo.' || e.slug || '@demo.lovenza.invalid';
    if u.id is null then continue; end if;
    if exists (select 1 from public.events ev where ev.creator_id = u.id and ev.title = e.title and ev.starts_at > now()) then continue; end if;
    insert into public.events (creator_id, city_id, title, description, category, venue, starts_at, capacity, status, moderated_at)
    values (u.id, (select id from public.cities where name = e.city), e.title, e.descr, e.cat, e.venue,
            (date_trunc('day', now() at time zone 'America/Bogota') + make_interval(days => e.in_days, hours => e.hr)) at time zone 'America/Bogota',
            e.cap, 'published', now())
    returning id into v_ev;
    insert into public.event_attendees (event_id, user_id) values (v_ev, u.id);
    -- Algunas personas demo ya se apuntaron.
    insert into public.event_attendees (event_id, user_id)
    select v_ev, p.id from public.profiles p join auth.users au on au.id = p.id
    where p.is_demo and p.status = 'approved' and p.city_id = (select id from public.cities where name = e.city)
      and p.id <> u.id and au.email not like 'demo.admin%'
    order by md5(p.id::text || e.title) limit 2
    on conflict do nothing;
  end loop;
end $$;
