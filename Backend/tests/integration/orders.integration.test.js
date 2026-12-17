import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import mongoose from 'mongoose';
import Category from '../../src/modules/categories/models/category.model.js';
import InventoryAdjustment from '../../src/modules/inventory/models/inventory-adjustment.model.js';
import Product from '../../src/modules/products/models/product.model.js';
import User from '../../src/modules/users/models/user.model.js';
import Order from '../../src/modules/orders/models/order.model.js';
import { createOrderService } from '../../src/modules/orders/services/order.service.js';
import { getMongoIntegrationSkipReason } from '../helpers/mongodb.js';

const skip = getMongoIntegrationSkipReason();

test('orders: atomic stock, no overselling, idempotency, cancel restock', { skip }, async (t) => {
  try {
    await mongoose.connect(process.env.MONGODB_TEST_URI, { serverSelectionTimeoutMS: 5000 });
  } catch (error) {
    if (error.name !== 'MongooseServerSelectionError') throw error;
    await mongoose.disconnect();
    t.skip('Dedicated MongoDB test database is unavailable');
    return;
  }
  await Promise.all([Category.init(), Product.init(), User.init(), Order.init(), InventoryAdjustment.init()]);

  const id = randomUUID();
  const service = createOrderService({
    orderModel: Order, productModel: Product, categoryModel: Category, userModel: User,
    inventoryAdjustmentModel: InventoryAdjustment, shipping: { flatFee: 40, freeThreshold: 1000 },
  });
  let category, product, user;
  try {
    category = await Category.create({ name: `Cat ${id}`, slug: `cat-${id}`, status: 'active' });
    product = await Product.create({
      name: `Prod ${id}`, slug: `prod-${id}`, description: 'order test', sku: `S-${id.slice(0, 8)}`,
      categoryId: category._id, originalPrice: 200, sellingPrice: 150, stock: 3, status: 'active',
    });
    user = await User.create({
      name: 'Buyer', email: `buyer-${id}@example.test`, password: 'x'.repeat(10),
      addresses: [{ name: 'Buyer', mobile: '+919876543210', pinCode: '110001', city: 'Delhi', state: 'Delhi', addressLine: '1 Test Road' }],
    });
    const addressId = String(user.addresses[0]._id);
    const items = (quantity) => [{ productId: String(product._id), variantId: null, quantity }];

    const quote = await service.quote(items(2));
    assert.equal(quote.totals.subtotal, 300);
    assert.equal(quote.totals.shippingFee, 40);

    const order = await service.create(user._id, { items: items(2), addressId, clientRequestId: `req-${id}` });
    assert.equal(order.total, 340);
    assert.equal((await Product.findById(product._id)).stock, 1);
    const again = await service.create(user._id, { items: items(2), addressId, clientRequestId: `req-${id}` });
    assert.equal(String(again._id), String(order._id));
    assert.equal((await Product.findById(product._id)).stock, 1, 'idempotent retry must not deduct twice');

    await assert.rejects(() => service.create(user._id, { items: items(2), addressId }), /Only 1/);
    assert.equal((await Product.findById(product._id)).stock, 1, 'failed order must not change stock');

    const results = await Promise.allSettled([
      service.create(user._id, { items: items(1), addressId }),
      service.create(user._id, { items: items(1), addressId }),
    ]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1, 'only one buyer wins the last unit');
    assert.equal((await Product.findById(product._id)).stock, 0);

    const cancelled = await service.cancelForUser(user._id, order._id);
    assert.equal(cancelled.status, 'cancelled');
    assert.equal((await Product.findById(product._id)).stock, 2);
    await assert.rejects(() => service.cancelForUser(user._id, order._id), /no longer be cancelled/);
  } finally {
    if (user) {
      await Order.deleteMany({ userId: user._id });
      await User.deleteOne({ _id: user._id });
    }
    if (product) {
      await InventoryAdjustment.deleteMany({ productId: product._id });
      await Product.deleteOne({ _id: product._id });
    }
    if (category) await Category.deleteOne({ _id: category._id });
    await mongoose.disconnect();
  }
});
