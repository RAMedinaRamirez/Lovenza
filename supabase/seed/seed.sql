-- ============================================================================
-- DATOS DE DEMOSTRACIÓN · Lovenza (Colombia)
-- Todos los perfiles llevan is_demo = true y correos @demo.lovenza.invalid.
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
    ('valentina', 'Valentina', 'woman', '1996-03-14', 'Bogotá',    4.6533, -74.0602, 'available_now',  'Me encanta el café de especialidad y bailar salsa los viernes.', array['es','en'], array['coffee','salsa','travel']),
    ('camila',    'Camila',    'woman', '1993-08-02', 'Bogotá',    4.7012, -74.0425, 'available_soon', 'Arquitecta, amante del cine y de las caminatas por los cerros.', array['es'],      array['cinema','nature','art']),
    ('mariana',   'Mariana',   'woman', '1999-11-21', 'Bogotá',    4.6097, -74.0817, 'available_now',  'Estudiante de idiomas. Busco amistades para practicar inglés.', array['es','en','pt'], array['languages','music','reading']),
    ('isabella',  'Isabella',  'woman', '1991-01-30', 'Medellín',  6.2088, -75.5672, 'available_now',  'Paisa de corazón, foodie y fanática del gimnasio.', array['es'], array['food','fitness','nightlife']),
    ('daniela',   'Daniela',   'woman', '1995-06-09', 'Medellín',  6.2518, -75.5636, 'available_soon', 'Diseñadora. Planes tranquilos, museos y buena conversación.', array['es','en'], array['art','coffee','cinema']),
    ('sofia',     'Sofía',     'woman', '1997-04-17', 'Cartagena', 10.4236, -75.5480, 'available_now', 'Amo el mar, los atardeceres y la música en vivo.', array['es','en'], array['beach','music','dancing']),
    ('andres',    'Andrés',    'man',   '1990-09-12', 'Bogotá',    4.6680, -74.0530, null, null, array['es','en'], array['coffee','travel']),
    ('santiago',  'Santiago',  'man',   '1994-02-25', 'Medellín',  6.2300, -75.5800, null, null, array['es'], array['fitness','food'])
  ) as t(slug, name, gender, birth, city, lat, lng, avail, bio, langs, interests)
  loop
    select id into v_id from auth.users where email = 'demo.' || d.slug || '@demo.lovenza.invalid';
    if v_id is not null then continue; end if;

    insert into auth.users (email, phone, raw_user_meta_data, email_confirmed_at, phone_confirmed_at)
    values ('demo.' || d.slug || '@demo.lovenza.invalid', null,
            jsonb_build_object('gender', d.gender, 'display_name', d.name, 'birth_date', d.birth,
                               'country_code', 'CO', 'city_id', (select id from public.cities where name = d.city),
                               'is_demo', true, 'terms_accepted', true),
            now(), now())
    returning id into v_id;

    update public.profiles set bio = d.bio, bio_moderation = 'approved', languages = d.langs,
           looking_for = array['friendship','dating'], status = 'approved', last_active_at = now()
    where id = v_id;
    insert into public.profile_interests (user_id, interest_id)
    select v_id, i.id from public.interests i where i.slug = any(d.interests);

    v_pos := extensions.st_setsrid(extensions.st_makepoint(d.lng, d.lat), 4326)::extensions.geography;
    insert into public.locations_private (user_id, position, accuracy_m) values (v_id, v_pos, 50);

    if d.gender = 'woman' then
      v_cell := private.public_cell(v_pos);
      update public.availability set status = d.avail::public.availability_status, visible_in_search = true,
             allow_location_updates = true, public_cell = v_cell, public_point = private.display_point(v_cell, v_id),
             location_updated_at = now()
      where user_id = v_id;
    end if;
  end loop;
end $$;
