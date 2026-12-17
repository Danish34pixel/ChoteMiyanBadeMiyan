import { z } from 'zod';
import { ORDER_STATUSES } from '../models/order.model.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'ID is invalid');

export const cartItemSchema = z.object({
  productId: objectId,
  variantId: objectId.nullish().transform((v) => v || null),
  quantity: z.number().int().min(1).max(99),
});

export const cartValidateSchema = z.object({
  items: z.array(cartItemSchema).min(1).max(50),
});

export const createOrderSchema = z.object({
  items: z.array(cartItemSchema).min(1).max(50),
  addressId: objectId,
  paymentMethod: z.literal('cod').default('cod'),
  customerNote: z.string().trim().max(500).optional(),
  clientRequestId: z.string().trim().min(8).max(80).optional(),
});

export const orderIdSchema = z.object({ orderId: objectId });

export const orderListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(ORDER_STATUSES).optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional(),
});
