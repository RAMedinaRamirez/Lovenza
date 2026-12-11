import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeNext, fieldErrorsFrom } from './form.ts';

test('safeNext bloquea redirecciones externas', () => {
  assert.equal(safeNext('/app/chats'), '/app/chats');
  assert.equal(safeNext('https://evil.com'), '/app');
  assert.equal(safeNext('//evil.com'), '/app');
  assert.equal(safeNext('/\\evil.com'), '/app');
  assert.equal(safeNext(null), '/app');
});

test('fieldErrorsFrom toma el primer error por campo', () => {
  assert.deepEqual(fieldErrorsFrom([{ path: ['email'], message: 'a' }, { path: ['email'], message: 'b' }]), { email: 'a' });
});
