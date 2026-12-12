// Créditos, referidos y panel administrativo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withTx } from './support/db.mjs';

async function approveWoman(db, admin, id) {
  const [iv] = await db.sys(`insert into public.identity_verifications (user_id, provider, provider_session_id)
                             values ($1, 'test', gen_random_uuid()::text) returning id`, [id]);
  await db.as(admin, `select public.admin_review_identity($1, true)`, [iv.id]);
  await db.as(admin, `select public.admin_set_profile_status($1, 'approved')`, [id]);
}

test('si la configuración lo exige, no se aprueba a nadie sin verificación de identidad', () =>
  withTx(async (db) => {
    const admin = await db.createUser({ gender: 'man', name: 'Admin' });
    await db.makeAdmin(admin);
    const eva = await db.createUser({ gender: 'woman', name: 'Eva' });
    const sam = await db.createUser({ gender: 'nonbinary', name: 'Sam' });
    await db.sys(`update public.app_settings set value = '{"require_identity_for_approval": true}' where key = 'verification'`);
    assert.match(await db.asFails(admin, `select public.admin_set_profile_status($1, 'approved')`, [eva]), /identity_not_verified/);
    assert.match(await db.asFails(admin, `select public.admin_set_profile_status($1, 'approved')`, [sam]), /identity_not_verified/);
    await db.sys(`update public.app_settings set value = '{"require_identity_for_approval": false}' where key = 'verification'`);
    await db.as(admin, `select public.admin_set_profile_status($1, 'approved')`, [sam]);
  }));

test('bono de bienvenida y premios por referidas verificadas, sin duplicados', () =>
  withTx(async (db) => {
    const admin = await db.createUser({ gender: 'man', name: 'Admin' });
    await db.makeAdmin(admin);
    const madrina = await db.createUser({ gender: 'woman', name: 'Madrina' });
    await approveWoman(db, admin, madrina);
    const [{ code }] = await db.as(madrina, `select code from public.referral_codes where user_id = $1`, [madrina]);

    let [w] = await db.as(madrina, `select balance from public.credit_wallets where user_id = $1`, [madrina]);
    assert.equal(w.balance, 500, 'bono de bienvenida');

    for (let i = 1; i <= 5; i++) {
      const ref = await db.createUser({ gender: 'woman', name: `Ref${i}`, referral: code });
      await approveWoman(db, admin, ref);
    }
    [w] = await db.as(madrina, `select balance from public.credit_wallets where user_id = $1`, [madrina]);
    // 500 bienvenida + 5 × 100 + hito de 5 (500)
    assert.equal(w.balance, 1500);

    // Reaprobar no vuelve a pagar.
    const [ref1] = await db.sys(`select referred_id from public.referrals where referrer_id = $1 limit 1`, [madrina]);
    await db.as(admin, `select public.admin_set_profile_status($1, 'suspended')`, [ref1.referred_id]);
    await db.as(admin, `select public.admin_set_profile_status($1, 'approved')`, [ref1.referred_id]);
    [w] = await db.as(madrina, `select balance from public.credit_wallets where user_id = $1`, [madrina]);
    assert.equal(w.balance, 1500);
  }));

test('nadie puede modificar su saldo ni su historial de créditos', () =>
  withTx(async (db) => {
    const eva = await db.createUser({ gender: 'woman', name: 'Eva' });
    await db.as(eva, `update public.credit_wallets set balance = 99999 where user_id = $1`, [eva]);
    const [w] = await db.sys(`select balance from public.credit_wallets where user_id = $1`, [eva]);
    assert.equal(w.balance, 0);
    assert.match(await db.asFails(eva, `insert into public.credit_transactions (user_id, amount, kind) values ($1, 1000, 'admin_adjustment')`, [eva]),
      /row-level security/);
  }));

test('destacar el perfil gasta créditos y falla sin saldo suficiente', () =>
  withTx(async (db) => {
    const admin = await db.createUser({ gender: 'man', name: 'Admin' });
    await db.makeAdmin(admin);
    const eva = await db.createUser({ gender: 'woman', name: 'Eva' });
    await approveWoman(db, admin, eva);
    await db.as(eva, `select public.boost_profile(2)`); // 100 créditos
    const [w] = await db.as(eva, `select balance from public.credit_wallets where user_id = $1`, [eva]);
    assert.equal(w.balance, 400);
    assert.match(await db.asFails(eva, `select public.boost_profile(72)`), /insufficient_credits/);
  }));

test('las funciones de administración rechazan a usuarios normales', () =>
  withTx(async (db) => {
    const luis = await db.createUser({ gender: 'man', name: 'Luis' });
    const eva = await db.createUser({ gender: 'woman', name: 'Eva' });
    for (const sql of [
      [`select public.admin_set_profile_status($1, 'approved')`, [eva]],
      [`select public.admin_adjust_credits($1, 1000, 'regalo')`, [eva]],
      [`select public.admin_update_setting('commerce', '{"payments_enabled": true}')`, []],
      [`select public.admin_grant_role($1, 'admin')`, [luis]],
      [`select public.admin_dashboard_stats()`, []],
    ]) {
      assert.match(await db.asFails(luis, sql[0], sql[1]), /forbidden/);
    }
    assert.equal((await db.as(luis, `select * from public.admin_audit_logs`)).length, 0);
  }));

test('un moderador no puede nombrar administradores; las acciones quedan auditadas e inmutables', () =>
  withTx(async (db) => {
    const mod = await db.createUser({ gender: 'man', name: 'Mod' });
    await db.makeAdmin(mod, 'moderator');
    const admin = await db.createUser({ gender: 'man', name: 'Admin' });
    await db.makeAdmin(admin);
    const luis = await db.createUser({ gender: 'man', name: 'Luis' });

    assert.match(await db.asFails(mod, `select public.admin_grant_role($1, 'admin')`, [luis]), /forbidden/);
    assert.match(await db.asFails(admin, `select public.admin_grant_role($1, 'admin')`, [luis]), /forbidden/, 'solo superadmin');

    await db.as(mod, `select public.admin_set_profile_status($1, 'suspended', 'spam')`, [luis]);
    const logs = await db.as(admin, `select action, actor_id from public.admin_audit_logs where target_id = $1`, [luis]);
    assert.deepEqual(logs.map((l) => l.action), ['profile.set_status']);
    assert.equal(logs[0].actor_id, mod);
    await db.as(admin, `delete from public.admin_audit_logs`);
    assert.equal((await db.sys(`select count(*)::int c from public.admin_audit_logs`))[0].c, 1, 'el registro no se puede borrar');

    // La cuenta suspendida ya no puede operar.
    assert.match(await db.asFails(luis, `select public.update_my_location(4.6, -74.06)`), /account_suspended/);
  }));

test('el panel de estadísticas excluye los datos de demostración', () =>
  withTx(async (db) => {
    const admin = await db.createUser({ gender: 'man', name: 'Admin' });
    await db.makeAdmin(admin);
    const [{ admin_dashboard_stats: s }] = await db.as(admin, `select public.admin_dashboard_stats()`);
    const [{ c }] = await db.sys(`select count(*)::int c from public.profiles where not is_demo`);
    assert.equal(s.users_total, c);
  }));

test('configuración: el módulo de pagos arranca desactivado y solo admins lo cambian', () =>
  withTx(async (db) => {
    const [{ value }] = await db.as(null, `select value from public.app_settings where key = 'commerce'`);
    assert.equal(value.payments_enabled, false);
    assert.equal((await db.as(null, `select key from public.app_settings where key = 'credits'`)).length, 0, 'ajuste privado');
  }));
