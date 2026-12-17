import { getOrderRuntime } from '../order-runtime.js';

const svc = () => getOrderRuntime().orderService;
const ok = (res, data, status = 200, message) =>
  res.status(status).json({ success: true, ...(message ? { message } : {}), data });

export async function validateCart(req, res) {
  ok(res, await svc().quote(req.body.items));
}
export async function placeOrder(req, res) {
  const order = await svc().create(req.auth.userId, req.body);
  ok(res, { order }, 201, 'Order placed successfully');
}
export async function listMyOrders(req, res) {
  ok(res, await svc().listForUser(req.auth.userId, req.validatedQuery));
}
export async function getMyOrder(req, res) {
  ok(res, { order: await svc().getForUser(req.auth.userId, req.params.orderId) });
}
export async function cancelMyOrder(req, res) {
  ok(res, { order: await svc().cancelForUser(req.auth.userId, req.params.orderId) }, 200, 'Order cancelled');
}
export async function listAdminOrders(req, res) {
  ok(res, await svc().listAdmin(req.validatedQuery));
}
export async function getAdminOrder(req, res) {
  ok(res, { order: await svc().getAdmin(req.params.orderId) });
}
export async function updateAdminOrderStatus(req, res) {
  const order = await svc().transition(req.params.orderId, req.body.status, req.auth.userId, req.body.note || '');
  ok(res, { order }, 200, 'Order updated');
}
