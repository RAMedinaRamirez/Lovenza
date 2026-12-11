// Utilidades de prueba: cada prueba corre en una transacción que se revierte al final.
import pg from 'pg';

export const DB_URL = process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:54329/lovenza_test';

export async function withTx(fn) {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    await client.query('begin');
    const ctx = makeCtx(client);
    await fn(ctx);
  } finally {
    await client.query('rollback').catch(() => {});
    await client.end();
  }
}

function makeCtx(client) {
  let sp = 0;
  const ctx = {
    client,
    /** Ejecuta SQL como superusuario (equivale a service/postgres). */
    async sys(sql, params = []) {
      await client.query('reset role');
      await client.query(`select set_config('request.jwt.claims', '', true)`);
      return (await client.query(sql, params)).rows;
    },
    /** Ejecuta SQL como un usuario autenticado concreto (o anónimo si uid = null). */
    async as(uid, sql, params = []) {
      await client.query('reset role');
      if (uid) {
        await client.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
        await client.query('set local role authenticated');
      } else {
        await client.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ role: 'anon' })]);
        await client.query('set local role anon');
      }
      return (await client.query(sql, params)).rows;
    },
    /** Igual que as(), pero devuelve el mensaje de error esperado (y deja la transacción usable). */
    async asFails(uid, sql, params = []) {
      const name = `sp${++sp}`;
      await client.query(`savepoint ${name}`);
      try {
        await ctx.as(uid, sql, params);
      } catch (e) {
        await client.query(`rollback to savepoint ${name}`);
        return e.message;
      }
      await client.query(`release savepoint ${name}`);
      return null;
    },
    async createUser({ gender, name = 'Test', birth = '1995-01-01', phoneConfirmed = false, referral = null, city = 'Bogotá', demo = false, approved = false, interestedIn = [], lookingFor = [] }) {
      const email = `${name.toLowerCase()}.${Math.random().toString(36).slice(2, 10)}@test.invalid`;
      const phone = phoneConfirmed ? `+57300${Math.floor(1000000 + Math.random() * 8999999)}` : null;
      const rows = await ctx.sys(
        `insert into auth.users (email, phone, raw_user_meta_data, email_confirmed_at, phone_confirmed_at)
         values ($1, $2, jsonb_build_object('gender', $3::text, 'display_name', $4::text, 'birth_date', $5::text,
                 'country_code', 'CO', 'city_id', (select id from public.cities where name = $6), 'referral_code', $7::text,
                 'is_demo', $8::boolean),
                 now(), case when $2::text is not null then now() end)
         returning id`,
        [email, phone, gender, name, birth, city, referral, demo],
      );
      const id = rows[0].id;
      if (approved || interestedIn.length || lookingFor.length) {
        await ctx.sys(`update public.profiles set status = case when $2 then 'approved'::public.profile_status else status end,
                       interested_in = $3::public.gender_identity[], looking_for = $4::text[] where id = $1`,
          [id, approved, interestedIn, lookingFor]);
      }
      return id;
    },
    /** Mujer aprobada, disponible y con ubicación exacta guardada. */
    async createAvailableWoman({ name = 'Ana', lat, lng, gender = 'woman', interestedIn = [], lookingFor = [] }) {
      const id = await ctx.createUser({ gender, name, demo: true, interestedIn, lookingFor });
      await ctx.sys(`update public.profiles set status = 'approved' where id = $1`, [id]);
      await ctx.as(id, `select public.update_my_location($1, $2, 10)`, [lat, lng]);
      await ctx.as(id, `select public.set_availability('available_now', true, true)`);
      return id;
    },
    async placeUser(id, lat, lng) {
      await ctx.as(id, `select public.update_my_location($1, $2, 10)`, [lat, lng]);
    },
    async makeAdmin(id, role = 'admin') {
      await ctx.sys(`insert into public.user_roles (user_id, role) values ($1, $2)`, [id, role]);
    },
  };
  return ctx;
}
