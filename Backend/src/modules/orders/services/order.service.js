import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { AppError } from '../../../utils/app-error.js';

const paise = (rupees) => Math.round(Number(rupees) * 100);
const rupees = (value) => value / 100;

const TRANSITIONS = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export function loadShippingConfig(env = process.env) {
  const flat = Number(env.SHIPPING_FLAT_FEE ?? 0);
  const threshold = Number(env.FREE_SHIPPING_THRESHOLD ?? 0);
  return {
    flatFee: Number.isFinite(flat) && flat >= 0 ? flat : 0,
    freeThreshold: Number.isFinite(threshold) && threshold >= 0 ? threshold : 0,
  };
}

export function calculateTotals(lineTotals, { flatFee, freeThreshold }) {
  const subtotal = lineTotals.reduce((sum, value) => sum + paise(value), 0);
  const free = freeThreshold > 0 && subtotal >= paise(freeThreshold);
  const shipping = free ? 0 : paise(flatFee);
  return {
    subtotal: rupees(subtotal),
    shippingFee: rupees(shipping),
    total: rupees(subtotal + shipping),
  };
}

function mergeItems(items) {
  const merged = new Map();
  for (const item of items) {
    const key = `${item.productId}:${item.variantId ?? ''}`;
    const existing = merged.get(key);
    if (existing) existing.quantity += item.quantity;
    else merged.set(key, { ...item });
  }
  return [...merged.values()];
}

function resolveStockItem(product, variantId) {
  if (product.variants?.length) {
    if (!variantId) throw new AppError(`Choose an option for "${product.name}"`, 400);
    const variant = product.variants.find((v) => String(v._id) === String(variantId));
    if (!variant) throw new AppError(`That option of "${product.name}" is no longer available`, 409);
    return variant;
  }
  if (variantId) throw new AppError(`"${product.name}" has no options`, 400);
  return product;
}

function attributesOf(stockItem) {
  const raw = stockItem.attributes;
  if (!raw) return {};
  return raw instanceof Map ? Object.fromEntries(raw) : { ...raw };
}

export function createOrderService({
  orderModel,
  productModel,
  categoryModel,
  userModel,
  inventoryAdjustmentModel,
  startSession = () => mongoose.startSession(),
  shipping = loadShippingConfig(),
}) {
  async function activeProducts(ids, session) {
    let query = productModel.find({ _id: { $in: ids }, status: 'active' });
    if (session) query = query.session(session);
    const products = await query;
    const categoryIds = [
      ...new Set(
        products.flatMap((p) => [p.categoryId, p.subcategoryId].filter(Boolean).map(String)),
      ),
    ];
    const categories = categoryIds.length
      ? await categoryModel.find({ _id: { $in: categoryIds }, status: 'active' }).select('_id').lean()
      : [];
    const activeCategories = new Set(categories.map((c) => String(c._id)));
    return new Map(
      products
        .filter(
          (p) =>
            activeCategories.has(String(p.categoryId)) &&
            (!p.subcategoryId || activeCategories.has(String(p.subcategoryId))),
        )
        .map((p) => [String(p._id), p]),
    );
  }

  function describe(product, stockItem, quantity) {
    const image = stockItem.images?.[0]?.url || product.images?.[0]?.url || '';
    return {
      productId: product._id,
      variantId: stockItem === product ? null : stockItem._id,
      slug: product.slug,
      name: product.name,
      sku: stockItem.sku,
      image,
      attributes: attributesOf(stockItem),
      unitPrice: stockItem.sellingPrice,
      originalPrice: stockItem.originalPrice,
      quantity,
      lineTotal: rupees(paise(stockItem.sellingPrice) * quantity),
    };
  }

  function orderNumber() {
    const d = new Date();
    const stamp = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
    return `CMBM-${stamp}-${randomBytes(3).toString('hex').toUpperCase()}`;
  }

  async function restock(order, actorId, reason, session) {
    for (const item of order.items) {
      const product = await productModel.findById(item.productId).session(session);
      if (!product) continue;
      const stockItem = item.variantId
        ? product.variants.find((v) => String(v._id) === String(item.variantId))
        : product;
      if (!stockItem) continue;
      const before = stockItem.stock;
      const filter = item.variantId
        ? { _id: item.productId, 'variants._id': item.variantId }
        : { _id: item.productId };
      const inc = item.variantId
        ? { $inc: { 'variants.$.stock': item.quantity } }
        : { $inc: { stock: item.quantity } };
      await productModel.updateOne(filter, inc, { session });
      await inventoryAdjustmentModel.create(
        [
          {
            productId: item.productId,
            variantId: item.variantId ?? null,
            sku: item.sku,
            delta: item.quantity,
            quantityBefore: before,
            quantityAfter: before + item.quantity,
            reason,
            adjustedBy: actorId,
          },
        ],
        { session },
      );
    }
  }

  return {
    /** Public cart check: current price, stock and availability of each line. */
    async quote(items) {
      const merged = mergeItems(items);
      const products = await activeProducts([...new Set(merged.map((i) => i.productId))]);
      const lines = merged.map((item) => {
        const product = products.get(String(item.productId));
        if (!product) {
          return { ...item, available: false, issue: 'This product is no longer available' };
        }
        let stockItem;
        try {
          stockItem = resolveStockItem(product, item.variantId);
        } catch (error) {
          return { ...item, name: product.name, slug: product.slug, available: false, issue: error.message };
        }
        const line = describe(product, stockItem, item.quantity);
        const inStock = stockItem.stock >= item.quantity;
        return {
          ...line,
          productId: String(line.productId),
          variantId: line.variantId ? String(line.variantId) : null,
          stock: stockItem.stock,
          available: inStock,
          issue: inStock
            ? undefined
            : stockItem.stock > 0
              ? `Only ${stockItem.stock} left`
              : 'Out of stock',
        };
      });
      const payable = lines.filter((l) => l.available);
      return {
        items: lines,
        totals: calculateTotals(payable.map((l) => l.lineTotal), shipping),
        shipping: { flatFee: shipping.flatFee, freeThreshold: shipping.freeThreshold },
      };
    },

    async create(userId, { items, addressId, customerNote, clientRequestId }) {
      if (clientRequestId) {
        const existing = await orderModel.findOne({ userId, clientRequestId });
        if (existing) return existing;
      }
      const user = await userModel.findById(userId);
      const address = user?.addresses?.id?.(addressId);
      if (!address) throw new AppError('Delivery address not found', 404);
      const merged = mergeItems(items);

      const session = await startSession();
      let order;
      try {
        await session.withTransaction(async () => {
          order = undefined;
          const products = await activeProducts(
            [...new Set(merged.map((i) => i.productId))],
            session,
          );
          const lines = [];
          for (const item of merged) {
            const product = products.get(String(item.productId));
            if (!product) throw new AppError('A product in your cart is no longer available', 409);
            const stockItem = resolveStockItem(product, item.variantId);
            const filter = stockItem === product
              ? { _id: product._id, stock: { $gte: item.quantity } }
              : { _id: product._id, variants: { $elemMatch: { _id: stockItem._id, stock: { $gte: item.quantity } } } };
            const inc = stockItem === product
              ? { $inc: { stock: -item.quantity } }
              : { $inc: { 'variants.$.stock': -item.quantity } };
            const result = await productModel.updateOne(filter, inc, { session });
            if (result.modifiedCount !== 1) {
              throw new AppError(
                stockItem.stock > 0
                  ? `Only ${stockItem.stock} of "${product.name}" left in stock`
                  : `"${product.name}" is out of stock`,
                409,
              );
            }
            lines.push({ line: describe(product, stockItem, item.quantity), before: stockItem.stock });
          }
          const totals = calculateTotals(lines.map(({ line }) => line.lineTotal), shipping);
          const number = orderNumber();
          [order] = await orderModel.create(
            [
              {
                orderNumber: number,
                userId,
                clientRequestId: clientRequestId || undefined,
                items: lines.map(({ line }) => line),
                shippingAddress: {
                  name: address.name,
                  mobile: address.mobile,
                  pinCode: address.pinCode,
                  city: address.city,
                  state: address.state,
                  addressLine: address.addressLine,
                },
                paymentMethod: 'cod',
                paymentStatus: 'pending',
                status: 'placed',
                ...totals,
                customerNote: customerNote || '',
                statusHistory: [{ status: 'placed', by: userId, note: 'Order placed' }],
              },
            ],
            { session },
          );
          await inventoryAdjustmentModel.create(
            lines.map(({ line, before }) => ({
              productId: line.productId,
              variantId: line.variantId,
              sku: line.sku,
              delta: -line.quantity,
              quantityBefore: before,
              quantityAfter: before - line.quantity,
              reason: `Order ${number}`,
              adjustedBy: userId,
            })),
            { session, ordered: true },
          );
        });
      } finally {
        await session.endSession();
      }
      return order;
    },

    async listForUser(userId, { page, limit }) {
      const filter = { userId };
      const [orders, total] = await Promise.all([
        orderModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        orderModel.countDocuments(filter),
      ]);
      return { orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    },

    async getForUser(userId, orderId) {
      const order = await orderModel.findOne({ _id: orderId, userId }).lean();
      if (!order) throw new AppError('Order not found', 404);
      return order;
    },

    async cancelForUser(userId, orderId) {
      const order = await orderModel.findOne({ _id: orderId, userId });
      if (!order) throw new AppError('Order not found', 404);
      if (!['placed', 'confirmed'].includes(order.status)) {
        throw new AppError('This order can no longer be cancelled', 409);
      }
      return this.transition(orderId, 'cancelled', userId, 'Cancelled by customer');
    },

    async listAdmin({ page, limit, status }) {
      const filter = status ? { status } : {};
      const [orders, total] = await Promise.all([
        orderModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        orderModel.countDocuments(filter),
      ]);
      return { orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    },

    async getAdmin(orderId) {
      const order = await orderModel.findById(orderId).lean();
      if (!order) throw new AppError('Order not found', 404);
      return order;
    },

    async transition(orderId, nextStatus, actorId, note = '') {
      const session = await startSession();
      let updated;
      try {
        await session.withTransaction(async () => {
          const order = await orderModel.findById(orderId).session(session);
          if (!order) throw new AppError('Order not found', 404);
          if (!TRANSITIONS[order.status]?.includes(nextStatus)) {
            throw new AppError(`Cannot move an order from ${order.status} to ${nextStatus}`, 409);
          }
          const set = { status: nextStatus };
          if (nextStatus === 'delivered' && order.paymentMethod === 'cod') set.paymentStatus = 'paid';
          const result = await orderModel.updateOne(
            { _id: order._id, status: order.status },
            { $set: set, $push: { statusHistory: { status: nextStatus, by: actorId, note, at: new Date() } } },
            { session },
          );
          if (result.modifiedCount !== 1) throw new AppError('Order was updated by someone else, try again', 409);
          if (nextStatus === 'cancelled') {
            await restock(order, actorId, `Order ${order.orderNumber} cancelled`, session);
          }
          updated = await orderModel.findById(orderId).session(session).lean();
        });
      } finally {
        await session.endSession();
      }
      return updated;
    },
  };
}
