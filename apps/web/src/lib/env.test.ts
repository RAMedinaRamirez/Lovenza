import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSiteUrl, normalizeSupabaseUrl } from './env.ts';

test('normaliza la URL de Supabase', () => {
  assert.equal(normalizeSupabaseUrl(' https://abc.supabase.co/ '), 'https://abc.supabase.co');
  assert.equal(normalizeSupabaseUrl('abc.supabase.co'), 'https://abc.supabase.co');
  assert.equal(normalizeSupabaseUrl('abcdefghijklmnopqrst'), 'https://abcdefghijklmnopqrst.supabase.co');
  assert.equal(normalizeSupabaseUrl('"https://abc.supabase.co/rest/v1/"'), 'https://abc.supabase.co');
  assert.equal(normalizeSupabaseUrl('http://127.0.0.1:54321'), 'http://127.0.0.1:54321');
  assert.equal(normalizeSupabaseUrl(''), '');
});

test('normaliza la URL del sitio', () => {
  assert.equal(normalizeSupabaseUrl('ffwtmeqwmmdtbgmzctiu.supabase.co/rest/v1'), 'https://ffwtmeqwmmdtbgmzctiu.supabase.co');
  assert.equal(normalizeSiteUrl('lovenza.divinasvip1.workers.dev'), 'https://lovenza.divinasvip1.workers.dev');
  assert.equal(normalizeSiteUrl('https://x.workers.dev/'), 'https://x.workers.dev');
});
