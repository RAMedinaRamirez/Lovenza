import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorMessage, parseApiErrorCode, formatApproxDistance, formatMoney } from './index.ts';

test('traduce códigos de error de la base de datos', () => {
  assert.equal(parseApiErrorCode('rate_limited:search'), 'rate_limited');
  assert.equal(errorMessage('duplicate_request'), 'Ya enviaste una solicitud a esta persona.');
  assert.equal(errorMessage('algo raro'), 'Algo salió mal. Inténtalo de nuevo.');
});

test('distancias siempre aproximadas', () => {
  assert.equal(formatApproxDistance(0.3), 'A menos de 5 km');
  assert.equal(formatApproxDistance(12), 'A unos 15 km');
});

test('moneda', () => {
  assert.match(formatMoney(2999, 'USD', 'en'), /\$29\.99/);
});
