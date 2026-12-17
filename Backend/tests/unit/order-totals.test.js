import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateTotals, loadShippingConfig } from '../../src/modules/orders/services/order.service.js';

test('totals use exact paise arithmetic', () => {
  const totals = calculateTotals([0.1, 0.2, 99.99], { flatFee: 0, freeThreshold: 0 });
  assert.deepEqual(totals, { subtotal: 100.29, shippingFee: 0, total: 100.29 });
});

test('flat shipping applies below the free-shipping threshold only', () => {
  const cfg = { flatFee: 49, freeThreshold: 500 };
  assert.equal(calculateTotals([499.99], cfg).total, 548.99);
  assert.equal(calculateTotals([500], cfg).shippingFee, 0);
  assert.equal(calculateTotals([300, 250], cfg).total, 550);
});

test('shipping config defaults to free and ignores invalid values', () => {
  assert.deepEqual(loadShippingConfig({}), { flatFee: 0, freeThreshold: 0 });
  assert.deepEqual(loadShippingConfig({ SHIPPING_FLAT_FEE: 'abc', FREE_SHIPPING_THRESHOLD: '-5' }), { flatFee: 0, freeThreshold: 0 });
});
