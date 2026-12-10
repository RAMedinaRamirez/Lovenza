// Solicitudes, chat, bloqueos, perfiles y permisos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withTx } from './support/db.mjs';

const P = { lat: 4.6486, lng: -74.0628 };

test('no se puede registrar a menores de 18 años', () =>
  withTx(async (db) => {
    const minorBirth = new Date(Date.now() - 17 * 365.25 * 86400e3).toISOString().slice(0, 10);
    await assert.rejects(db.createUser({ gender: 'woman', name: 'Menor', birth: minorBirth }), /must_be_adult/);
  }));

test('las mujeres empiezan en borrador y no son visibles hasta ser aprobadas', () =>
  withTx(async (db) => {
    const eva = await db.createUser({ gender: 'woman', name: 'Eva' });
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    const [p] = await db.sys(`select status from public.profiles where id = $1`, [eva]);
    assert.equal(p.status, 'draft');
    assert.equal((await db.as(man, `select id from public.profiles where id = $1`, [eva])).length, 0);
  }));

test('un usuario no puede cambiar su estado, género o marca demo, ni editar perfiles ajenos', () =>
  withTx(async (db) => {
    const eva = await db.createUser({ gender: 'woman', name: 'Eva' });
    const man = await db.createUser({ gender: 'man', name: 'Luis' });
    assert.match(await db.asFails(eva, `update public.profiles set status = 'approved' where id = $1`, [eva]), /forbidden_field_change/);
    assert.match(await db.asFails(man, `update public.profiles set gender = 'woman' where id = $1`, [man]), /forbidden_field_change/);
    await db.as(man, `update public.profiles set display_name = 'Hackeado' where id = $1`, [eva]);
    const [p] = await db.sys(`select display_name from public.profiles where id = $1`, [eva]);
    assert.equal(p.display_name, 'Eva');
    assert.match(await db.asFails(eva, `update public.profile_private set birth_date = '2015-01-01' where user_id = $1`, [eva]),
      /forbidden_field_change|check constraint/);
  }));

test('los hombres no ven perfiles de otros hombres', () =>
  withTx(async (db) => {
    const a = await db.createUser({ gender: 'man', name: 'Luis' });
    const b = await db.createUser({ gender: 'man', name: 'Pedro' });
    assert.equal((await db.as(a, `select id from public.profiles where id = $1`, [b])).length, 0);
  }));

test('enviar solicitudes exige teléfono verificado; sin duplicados', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...P });
    const noPhone = await db.createUser({ gender: 'man', name: 'Sin' });
    const luis = await db.createUser({ gender: 'man', name: 'Luis', phoneConfirmed: true });
    assert.match(await db.asFails(noPhone, `select public.send_contact_request($1)`, [ana]), /phone_verification_required/);
    await db.as(luis, `select public.send_contact_request($1, 'Hola')`, [ana]);
    assert.match(await db.asFails(luis, `select public.send_contact_request($1, 'Otra vez')`, [ana]), /duplicate_request/);
    assert.match(await db.asFails(luis, `insert into public.contact_requests (sender_id, recipient_id) values ($1, $2)`, [luis, ana]),
      /row-level security/);
  }));

test('flujo completo: solicitud aceptada → chat → bloqueo impide nuevos mensajes', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...P });
    const luis = await db.createUser({ gender: 'man', name: 'Luis', phoneConfirmed: true });
    const intruso = await db.createUser({ gender: 'man', name: 'Intruso', phoneConfirmed: true });

    const [{ send_contact_request: req }] = await db.as(luis, `select public.send_contact_request($1, 'Hola Ana')`, [ana]);
    // Ana ahora puede ver el perfil de Luis porque tienen una solicitud.
    assert.equal((await db.as(ana, `select id from public.profiles where id = $1`, [luis])).length, 1);
    // Solo la destinataria puede responder.
    assert.match(await db.asFails(luis, `select public.respond_contact_request($1, true)`, [req]), /request_not_found/);
    const [{ respond_contact_request: conv }] = await db.as(ana, `select public.respond_contact_request($1, true)`, [req]);

    await db.as(luis, `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'Hola!')`, [conv, luis]);
    await db.as(ana, `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'Qué tal')`, [conv, ana]);
    assert.equal((await db.as(luis, `select id from public.messages where conversation_id = $1`, [conv])).length, 2);

    // Un tercero no ve la conversación ni puede escribir en ella.
    assert.equal((await db.as(intruso, `select id from public.messages where conversation_id = $1`, [conv])).length, 0);
    assert.match(await db.asFails(intruso, `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'x')`, [conv, intruso]),
      /row-level security/);
    // Suplantar al remitente tampoco funciona.
    assert.match(await db.asFails(intruso, `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, 'x')`, [conv, luis]),
      /row-level security/);

    const [{ count: notif }] = await db.as(ana, `select count(*)::int from public.notifications where kind in ('contact_request','message')`);
    assert.ok(notif >= 2);

    await db.as(ana, `select public.block_user($1)`, [luis]);
    assert.match(await db.asFails(luis, `insert into public.messages (conversation_id, sender_id, body) values ($1, $2, '¿?')`, [conv, luis]),
      /blocked/);
    assert.match(await db.asFails(luis, `select public.send_contact_request($1)`, [ana]), /recipient_unavailable/);
    assert.match(await db.asFails(luis, `select public.get_profile_card($1)`, [ana]), /profile_not_found/);
  }));

test('las usuarias pueden cerrar la recepción de solicitudes', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...P });
    const luis = await db.createUser({ gender: 'man', name: 'Luis', phoneConfirmed: true });
    await db.as(ana, `update public.profiles set accepts_requests_from = 'nobody' where id = $1`, [ana]);
    assert.match(await db.asFails(luis, `select public.send_contact_request($1)`, [ana]), /recipient_not_accepting_requests/);
  }));

test('fotos: entran pendientes, en la carpeta propia, y no son visibles para otros hasta aprobarse', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...P });
    const luis = await db.createUser({ gender: 'man', name: 'Luis' });
    assert.match(await db.asFails(ana, `insert into public.profile_photos (user_id, storage_path) values ($1, $2)`,
      [ana, `${luis}/robada.jpg`]), /invalid_storage_path/);
    const [ph] = await db.as(ana,
      `insert into public.profile_photos (user_id, storage_path, is_primary, moderation_status) values ($1, $2, true, 'approved') returning id, moderation_status`,
      [ana, `${ana}/1.jpg`]);
    assert.equal(ph.moderation_status, 'pending', 'el cliente no puede autoaprobarse');
    assert.equal((await db.as(luis, `select id from public.profile_photos where user_id = $1`, [ana])).length, 0);
    assert.match(await db.asFails(ana, `update public.profile_photos set moderation_status = 'approved' where id = $1`, [ph.id]),
      /forbidden_field_change/);
  }));

test('favoritos y denuncias solo en nombre propio', () =>
  withTx(async (db) => {
    const ana = await db.createAvailableWoman({ name: 'Ana', ...P });
    const luis = await db.createUser({ gender: 'man', name: 'Luis' });
    const otro = await db.createUser({ gender: 'man', name: 'Otro' });
    await db.as(luis, `insert into public.favorites (user_id, target_id) values ($1, $2)`, [luis, ana]);
    assert.match(await db.asFails(luis, `insert into public.favorites (user_id, target_id) values ($1, $2)`, [otro, ana]), /row-level security/);
    assert.equal((await db.as(otro, `select * from public.favorites`)).length, 0);
    await db.as(ana, `insert into public.reports (reporter_id, target_user_id, reason) values ($1, $2, 'harassment')`, [ana, luis]);
    assert.match(await db.asFails(ana, `insert into public.reports (reporter_id, target_user_id, reason, status) values ($1, $2, 'spam', 'resolved')`,
      [ana, luis]), /row-level security/);
    assert.equal((await db.as(luis, `select * from public.reports`)).length, 0, 'el denunciado no ve la denuncia');
  }));
