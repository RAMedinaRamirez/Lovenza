// Pruebas de privacidad de la ubicación: la coordenada exacta nunca sale del servidor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withTx } from './support/db.mjs';

const BOGOTA_CHAPINERO = { lat: 4.6486, lng: -74.0628 };
const BOGOTA_USAQUEN = { lat: 4.6950, lng: -74.0310 };

test('visitantes anónimos no leen ubicaciones, disponibilidad ni datos privados', () =>
  withTx(async (db) => {
    await db.createAvailableWoman({ name: 'Ana', ...BOGOTA_CHAPINERO });
    for (const table of ['locations_private', 'availability', 'profile_private', 'location_shares', 'rate_limits']) {
      const rows = await db.as(null, `select * from public.${table}`).catch((e) => e.message);
      assert.ok(Array.isArray(rows) ? rows.length === 0 : /permission denied/.test(rows), `anon leyó ${table}`);
    }
    const err = await db.asFails(null, `select * from public.search_nearby_profiles(10)`);
    assert.match(err, /permission denied/);
  }));

test('un hombre no puede leer la tabla de ubicaciones ni la disponibilidad de otras personas', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...BOGOTA_CHAPINERO });
    const man = await db.createUser({ gender: 'man', name: 'Luis', phoneConfirmed: true });
    await db.placeUser(man, BOGOTA_USAQUEN.lat, BOGOTA_USAQUEN.lng);

    const locs = await db.as(man, `select user_id from public.locations_private`);
    assert.deepEqual(locs.map((r) => r.user_id), [man], 'solo debe ver su propia ubicación');
    const av = await db.as(man, `select user_id from public.availability where user_id = $1`, [ana]);
    assert.equal(av.length, 0);
    const pp = await db.as(man, `select * from public.profile_private where user_id = $1`, [ana]);
    assert.equal(pp.length, 0);
  }));

test('nadie puede escribir ubicaciones o disponibilidad directamente (solo vía RPC)', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...BOGOTA_CHAPINERO });
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    assert.match(
      await db.asFails(man, `insert into public.locations_private (user_id, position) values ($1, 'POINT(-74 4.6)')`, [man]),
      /row-level security/,
    );
    // Intentar falsificar la zona pública de otra persona o la propia: 0 filas afectadas.
    await db.as(ana, `update public.availability set public_cell = 'd2g6' where user_id = $1`, [ana]);
    await db.as(ana, `update public.locations_private set position = 'POINT(0 0)' where user_id = $1`, [ana]);
    const [row] = await db.sys(`select public_cell from public.availability where user_id = $1`, [ana]);
    assert.notEqual(row.public_cell, 'd2g6');
    const [loc] = await db.sys(`select extensions.st_y(position::extensions.geometry) lat from public.locations_private where user_id = $1`, [ana]);
    assert.ok(Math.abs(loc.lat - BOGOTA_CHAPINERO.lat) < 1e-6);
  }));

test('la búsqueda devuelve solo zonas aproximadas: punto dentro de la celda y distancia en tramos de 5 km', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...BOGOTA_CHAPINERO });
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    await db.placeUser(man, BOGOTA_USAQUEN.lat, BOGOTA_USAQUEN.lng);

    const rows = await db.as(man, `select * from public.search_nearby_profiles(10)`);
    const hit = rows.find((r) => r.profile_id === ana);
    assert.ok(hit, 'Ana debe aparecer en la búsqueda');
    assert.equal(hit.distance_km % 5, 0);
    assert.ok(!(Math.abs(hit.display_lat - BOGOTA_CHAPINERO.lat) < 1e-4 && Math.abs(hit.display_lng - BOGOTA_CHAPINERO.lng) < 1e-4),
      'el punto mostrado no puede ser la coordenada exacta');
    const [cell] = await db.sys(
      `select extensions.st_contains(extensions.st_setsrid(extensions.st_geomfromgeohash(a.public_cell), 4326),
                extensions.st_setsrid(extensions.st_makepoint($2, $3), 4326)) inside
       from public.availability a where a.user_id = $1`, [ana, hit.display_lng, hit.display_lat]);
    assert.equal(cell.inside, true, 'el punto mostrado debe estar dentro de la celda pública');
    assert.equal(Object.keys(hit).some((k) => /birth|phone|email|position/.test(k)), false);
  }));

test('el origen de la búsqueda no lo controla el cliente (no acepta coordenadas)', () =>
  withTx(async (db) => {
    const [fn] = await db.sys(
      `select pg_get_function_identity_arguments('public.search_nearby_profiles'::regproc) args`);
    assert.doesNotMatch(fn.args, /lat|lng|lon|point|geog/i);
  }));

test('sin ubicación propia no se puede buscar por radio; radios no permitidos se rechazan', () =>
  withTx(async (db) => {
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    assert.match(await db.asFails(man, `select * from public.search_nearby_profiles(10)`), /location_required/);
    await db.placeUser(man, BOGOTA_USAQUEN.lat, BOGOTA_USAQUEN.lng);
    assert.match(await db.asFails(man, `select * from public.search_nearby_profiles(1)`), /invalid_radius/);
  }));

test('límite de consultas: la búsqueda número 61 en una hora se bloquea', () =>
  withTx(async (db) => {
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    await db.placeUser(man, BOGOTA_USAQUEN.lat, BOGOTA_USAQUEN.lng);
    for (let i = 0; i < 60; i++) await db.as(man, `select count(*) from public.search_nearby_profiles(10)`);
    assert.match(await db.asFails(man, `select count(*) from public.search_nearby_profiles(10)`), /rate_limited:search/);
  }));

test('saltos de ubicación imposibles se rechazan (antitriangulación por teletransporte)', () =>
  withTx(async (db) => {
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    await db.placeUser(man, BOGOTA_USAQUEN.lat, BOGOTA_USAQUEN.lng);
    // Bogotá → Cartagena (~650 km) en segundos.
    assert.match(await db.asFails(man, `select public.update_my_location(10.39, -75.48)`), /implausible_location_jump/);
  }));

test('al desactivar la disponibilidad desaparece al instante de los resultados', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...BOGOTA_CHAPINERO });
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    await db.placeUser(man, BOGOTA_USAQUEN.lat, BOGOTA_USAQUEN.lng);
    assert.ok((await db.as(man, `select profile_id from public.search_nearby_profiles(10)`)).some((r) => r.profile_id === ana));

    await db.as(ana, `select public.set_availability('unavailable')`);
    assert.ok(!(await db.as(man, `select profile_id from public.search_nearby_profiles(10)`)).some((r) => r.profile_id === ana));
    const [a] = await db.sys(`select public_cell, public_point from public.availability where user_id = $1`, [ana]);
    assert.equal(a.public_cell, null);
    assert.equal(a.public_point, null);
  }));

test('perfil oculto: no aparece en búsquedas ni se puede abrir su tarjeta', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...BOGOTA_CHAPINERO });
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    await db.as(ana, `select public.set_availability('hidden')`);
    assert.match(await db.asFails(man, `select public.get_profile_card($1)`, [ana]), /profile_not_found/);
    assert.equal((await db.as(man, `select id from public.profiles where id = $1`, [ana])).length, 0);
  }));

test('ubicación exacta compartida: solo con consentimiento, solo para esa persona y revocable', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...BOGOTA_CHAPINERO });
    const luis = await db.createUser({ gender: 'man', name: 'Luis', phoneConfirmed: true, approved: true });
    const otro = await db.createUser({ gender: 'man', name: 'Otro', phoneConfirmed: true, approved: true });

    // Sin conversación no se puede compartir.
    assert.match(await db.asFails(ana, `select public.share_exact_location($1, 30)`, [luis]), /no_open_conversation/);

    const [{ send_contact_request: req }] = await db.as(luis, `select public.send_contact_request($1, 'Hola')`, [ana]);
    await db.as(ana, `select public.respond_contact_request($1, true)`, [req]);
    assert.match(await db.asFails(luis, `select * from public.get_shared_location($1)`, [ana]), /no_active_share/);

    const [{ share_exact_location: share }] = await db.as(ana, `select public.share_exact_location($1, 30)`, [luis]);
    const [loc] = await db.as(luis, `select * from public.get_shared_location($1)`, [ana]);
    assert.ok(Math.abs(loc.lat - BOGOTA_CHAPINERO.lat) < 1e-6, 'con permiso activo ve la ubicación exacta');
    assert.match(await db.asFails(otro, `select * from public.get_shared_location($1)`, [ana]), /no_active_share/);

    await db.as(ana, `select public.revoke_location_share($1)`, [share]);
    assert.match(await db.asFails(luis, `select * from public.get_shared_location($1)`, [ana]), /no_active_share/);
  }));

test('buscar en esta zona: solo perfiles aprobados, punto ajustado a la celda y mismos filtros', () =>
  withTx(async (db) => {
    const P = { lat: 3.4372, lng: -76.5225 }; // Cali: lejos de Bogotá
    const ana = await db.createAvailableWoman({ name: 'Ana', ...P, lookingFor: ['friendship'] });
    const draft = await db.createUser({ gender: 'man', name: 'Draft' });
    const tomas = await db.createUser({ gender: 'man', name: 'Tomas', approved: true });
    const area = (uid, lat, lng, extra = '') => db.as(uid,
      `select display_name, distance_km, display_lat, display_lng from public.search_area_profiles($1, $2, 10${extra})`, [lat, lng]);

    assert.match(await db.asFails(draft, `select * from public.search_area_profiles(3.43, -76.52)`), /profile_not_approved/);
    assert.match(await db.asFails(tomas, `select * from public.search_area_profiles(95, -76.52)`), /invalid_coordinates/);
    assert.match(await db.asFails(tomas, `select * from public.search_area_profiles(3.43, -76.52, 7)`), /invalid_radius/);

    // Sin ubicación propia también funciona, pero sin distancia.
    const rows = await area(tomas, P.lat, P.lng);
    const hit = rows.find((r) => r.display_name === 'Ana');
    assert.ok(hit, 'Ana debe aparecer al buscar en su zona');
    assert.equal(hit.distance_km, null);
    // El punto mostrado no es la posición exacta.
    assert.ok(Math.abs(hit.display_lat - P.lat) > 0 || Math.abs(hit.display_lng - P.lng) > 0);

    // Con ubicación propia en Bogotá: distancia en tramos de 5 km desde su zona.
    await db.placeUser(tomas, 4.6486, -74.0628);
    const far = (await area(tomas, P.lat, P.lng)).find((r) => r.display_name === 'Ana');
    assert.ok(far.distance_km > 200 && far.distance_km % 5 === 0);

    // Mover el punto dentro de la misma celda no cambia el resultado (no sirve para triangular).
    const a = (await area(tomas, P.lat, P.lng)).map((r) => r.display_name).sort();
    const b = (await area(tomas, P.lat + 0.004, P.lng - 0.004)).map((r) => r.display_name).sort();
    assert.deepEqual(a, b);

    // Mismos filtros que la búsqueda cercana.
    assert.equal((await area(tomas, P.lat, P.lng, `, p_looking_for => array['casual']`)).some((r) => r.display_name === 'Ana'), false);
    void ana;
  }));
