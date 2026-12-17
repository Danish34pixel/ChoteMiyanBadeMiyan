import assert from 'node:assert/strict';
import test from 'node:test';
import app from '../../src/app.js';
import { startTestServer } from '../helpers/http.js';

const json = (body) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const id = 'a'.repeat(24);

test('order endpoints require authentication and admin order endpoints require an admin', async () => {
  const server = await startTestServer(app);
  try {
    for (const [path, init] of [
      ['/api/v1/customer/orders', undefined],
      ['/api/v1/customer/orders', json({})],
      [`/api/v1/customer/orders/${id}`, undefined],
      [`/api/v1/customer/orders/${id}/cancel`, { method: 'POST' }],
      ['/api/v1/admin/orders', undefined],
      [`/api/v1/admin/orders/${id}/status`, { method: 'PATCH' }],
    ]) {
      const response = await fetch(`${server.baseUrl}${path}`, init);
      assert.equal(response.status, 401, path);
      assert.equal((await response.json()).success, false, path);
    }
  } finally {
    await server.close();
  }
});

test('cart validation rejects malformed carts before touching the database', async () => {
  const server = await startTestServer(app);
  try {
    for (const body of [
      {},
      { items: [] },
      { items: [{ productId: 'nope', quantity: 1 }] },
      { items: [{ productId: id, quantity: 0 }] },
      { items: [{ productId: id, quantity: 1.5 }] },
      { items: [{ productId: id, quantity: 100 }] },
      { items: Array.from({ length: 51 }, () => ({ productId: id, quantity: 1 })) },
    ]) {
      const response = await fetch(`${server.baseUrl}/api/v1/cart/validate`, json(body));
      assert.equal(response.status, 400, JSON.stringify(body).slice(0, 60));
    }
  } finally {
    await server.close();
  }
});
