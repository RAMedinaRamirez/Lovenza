import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageFrom, phoneE164, signupSchema, searchFiltersSchema, validateImageFile } from './index.ts';

test('ageFrom calcula la edad respetando el cumpleaños', () => {
  assert.equal(ageFrom('2000-12-11', new Date('2018-12-10T12:00:00Z')), 17);
  assert.equal(ageFrom('2000-12-10', new Date('2018-12-10T12:00:00Z')), 18);
});

test('teléfonos colombianos', () => {
  assert.ok(phoneE164.safeParse('+573001234567').success);
  assert.ok(!phoneE164.safeParse('+57123').success);
  assert.ok(!phoneE164.safeParse('3001234567').success);
});

test('registro: rechaza menores y exige aceptar términos', () => {
  const base = { gender: 'nonbinary', display_name: 'Sam', email: 'l@x.co', password: 'secreto1234', terms_accepted: true, looking_for: ['dating'], city_id: 1 };
  assert.ok(signupSchema.safeParse({ ...base, birth_date: '1990-01-01' }).success);
  const minor = new Date(Date.now() - 17 * 365.25 * 864e5).toISOString().slice(0, 10);
  assert.ok(!signupSchema.safeParse({ ...base, birth_date: minor }).success);
  assert.ok(!signupSchema.safeParse({ ...base, birth_date: '1990-01-01', terms_accepted: false }).success);
  assert.ok(!signupSchema.safeParse({ ...base, birth_date: '1990-01-01', gender: 'x' }).success);
  assert.ok(signupSchema.safeParse({ ...base, birth_date: '1990-01-01', gender: 'trans_man', interested_in: ['man', 'nonbinary'] }).success);
});

test('filtros: solo radios permitidos', () => {
  assert.ok(searchFiltersSchema.safeParse({ radius_km: 25 }).success);
  assert.ok(!searchFiltersSchema.safeParse({ radius_km: 1 }).success);
  assert.ok(!searchFiltersSchema.safeParse({ radius_km: 10, min_age: 40, max_age: 30 }).success);
});

test('imágenes: tipo y tamaño', () => {
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 1000 }), null);
  assert.ok(validateImageFile({ type: 'image/gif', size: 1000 }));
  assert.ok(validateImageFile({ type: 'image/png', size: 9 * 1024 * 1024 }));
});
