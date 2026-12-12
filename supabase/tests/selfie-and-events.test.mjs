// Verificación con selfie y eventos por ciudad.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withTx } from './support/db.mjs';

test('selfie: el gesto lo elige el servidor, solo el equipo aprueba y nadie se autoverifica', () =>
  withTx(async (db) => {
    const ana = await db.createUser({ gender: 'woman', name: 'Ana', approved: true });
    const otro = await db.createUser({ gender: 'man', name: 'Otro', approved: true });
    const mod = await db.createUser({ gender: 'man', name: 'Mod', approved: true });
    await db.makeAdmin(mod, 'moderator');

    assert.match(await db.asFails(ana, `update public.profiles set selfie_verified_at = now() where id = $1`, [ana]), /forbidden_field_change/);

    const [{ request_selfie_pose: req }] = await db.as(ana, `select public.request_selfie_pose()`);
    assert.ok(req.pose.length > 5);
    assert.match(await db.asFails(ana, `select public.submit_selfie($1, $2)`, [req.id, `${otro}/selfie.jpg`]), /invalid_storage_path/);
    assert.match(await db.asFails(otro, `select public.submit_selfie($1, $2)`, [req.id, `${otro}/selfie.jpg`]), /request_not_found/);
    await db.as(ana, `select public.submit_selfie($1, $2)`, [req.id, `${ana}/selfie.jpg`]);

    // Otra persona no ve la solicitud; la persona sí ve la suya.
    assert.equal((await db.as(otro, `select id from public.selfie_verifications`)).length, 0);
    assert.equal((await db.as(ana, `select id from public.selfie_verifications`)).length, 1);

    assert.match(await db.asFails(otro, `select public.admin_review_selfie($1, true)`, [req.id]), /forbidden|not_staff|permission/);
    await db.as(mod, `select public.admin_review_selfie($1, true)`, [req.id]);
    const [{ get_profile_card: card }] = await db.as(otro, `select public.get_profile_card($1)`, [ana]);
    assert.equal(card.selfie_verified, true);
  }));

test('eventos: solo perfiles aprobados los crean, pasan revisión y respetan fechas y cupos', () =>
  withTx(async (db) => {
    const draft = await db.createUser({ gender: 'man', name: 'Draft' });
    const org = await db.createUser({ gender: 'nonbinary', name: 'Org', approved: true });
    const ana = await db.createUser({ gender: 'woman', name: 'Ana', approved: true });
    const luis = await db.createUser({ gender: 'man', name: 'Luis', approved: true });
    const admin = await db.createUser({ gender: 'woman', name: 'Admin', approved: true });
    await db.makeAdmin(admin);
    const [{ id: city }] = await db.sys(`select id from public.cities where name = 'Cali'`);
    const create = (uid, when = `now() + interval '2 days'`, cap = 2) => db.as(uid,
      `select public.create_event($1, 'Café de prueba', 'Conversar', 'coffee', 'Parque del Perro', ${when}, null, ${cap}) as id`, [city]);

    assert.match(await db.asFails(draft, `select public.create_event($1, 'Café de prueba', null, 'coffee', 'Parque', now() + interval '2 days')`, [city]), /profile_not_approved/);
    assert.match(await db.asFails(org, `select public.create_event($1, 'Café de prueba', null, 'coffee', 'Parque', now() + interval '5 minutes')`, [city]), /invalid_event_date/);
    assert.match(await db.asFails(org, `select public.create_event($1, 'Café de prueba', null, 'escorts', 'Parque', now() + interval '2 days')`, [city]), /check constraint/);
    assert.match(await db.asFails(org, `insert into public.events (creator_id, city_id, title, category, venue, starts_at) values ($1, $2, 'Directo', 'coffee', 'Parque', now() + interval '1 day')`, [org, city]), /permission denied|row-level/);

    const [{ id }] = await create(org);
    const listed = async (uid) => (await db.as(uid, `select id, attendee_count, going from public.list_events($1)`, [city]));
    // Pendiente: solo quien organiza lo ve.
    assert.equal((await listed(ana)).length, 0);
    assert.equal((await listed(org)).length, 1);
    assert.match(await db.asFails(ana, `select public.join_event($1)`, [id]), /event_not_found/);
    assert.match(await db.asFails(org, `select public.admin_moderate_event($1, 'published')`, [id]), /forbidden|not_staff|permission/);

    await db.as(admin, `select public.admin_moderate_event($1, 'published')`, [id]);
    assert.equal((await listed(ana)).length, 1);

    // Asistentes visibles solo para quien va.
    assert.match(await db.asFails(ana, `select * from public.list_event_attendees($1)`, [id]), /forbidden/);
    await db.as(ana, `select public.join_event($1)`, [id]);
    assert.equal((await listed(ana))[0].going, true);
    assert.equal((await db.as(ana, `select * from public.list_event_attendees($1)`, [id])).length, 2);

    // Cupo de 2 (organizador + Ana): Luis no entra.
    assert.match(await db.asFails(luis, `select public.join_event($1)`, [id]), /event_full/);

    // Un bloqueo oculta el evento y su organizador.
    await db.as(org, `select public.block_user($1)`, [luis]);
    assert.equal((await listed(luis)).length, 0);

    await db.as(ana, `select public.leave_event($1)`, [id]);
    assert.equal((await listed(ana))[0].going, false);
    await db.as(org, `select public.cancel_event($1)`, [id]);
    assert.equal((await listed(ana)).length, 0);
  }));
