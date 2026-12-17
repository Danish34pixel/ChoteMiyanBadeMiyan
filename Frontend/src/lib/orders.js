export const ORDER_STATUS_LABEL = {
  placed: 'Order placed',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const NEXT_STATUSES = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const PAYMENT_LABEL = { cod: 'Cash on Delivery' };

export function formatDate(value) {
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function attributeText(attributes) {
  return Object.entries(attributes || {}).map(([k, v]) => `${k}: ${v}`).join(' · ');
}
