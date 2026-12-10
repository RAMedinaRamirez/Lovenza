#!/usr/bin/env node
// Recrea una base PostgreSQL local (con PostGIS) para pruebas: emulación mínima de Supabase,
// migraciones en orden y datos de demostración. Uso:
//   DATABASE_URL=postgres://postgres@localhost:54329/postgres node scripts/db-reset-local.mjs [nombre_db]
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const adminUrl = process.env.DATABASE_URL ?? 'postgres://postgres@localhost:54329/postgres';
const dbName = process.argv[2] ?? 'lovenza_test';
if (!/^[a-z0-9_]+$/.test(dbName)) throw new Error('Nombre de base no válido');
const dbUrl = adminUrl.replace(/\/[^/?]*(\?|$)/, `/${dbName}$1`);

const psql = (url, args) =>
  execFileSync('psql', [url, '-v', 'ON_ERROR_STOP=1', '-q', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });

psql(adminUrl, ['-c', `drop database if exists ${dbName} with (force)`]);
psql(adminUrl, ['-c', `create database ${dbName}`]);
psql(dbUrl, ['-c', `alter database ${dbName} set search_path = "$user", public, extensions`]);
psql(dbUrl, ['-f', join(root, 'supabase/tests/support/supabase_shim.sql')]);

const migDir = join(root, 'supabase/migrations');
for (const f of readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()) {
  process.stdout.write(`→ ${f}\n`);
  psql(dbUrl, ['-1', '-f', join(migDir, f)]);
}
if (!process.argv.includes('--no-seed')) {
  process.stdout.write('→ seed/seed.sql\n');
  psql(dbUrl, ['-1', '-f', join(root, 'supabase/seed/seed.sql')]);
}
process.stdout.write(`Base ${dbName} lista.\n`);
