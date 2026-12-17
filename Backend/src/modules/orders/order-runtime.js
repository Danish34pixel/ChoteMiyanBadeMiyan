import Category from '../categories/models/category.model.js';
import InventoryAdjustment from '../inventory/models/inventory-adjustment.model.js';
import Product from '../products/models/product.model.js';
import User from '../users/models/user.model.js';
import Order from './models/order.model.js';
import { createOrderService } from './services/order.service.js';

let runtime;

export function getOrderRuntime() {
  if (!runtime) {
    runtime = {
      orderService: createOrderService({
        orderModel: Order,
        productModel: Product,
        categoryModel: Category,
        userModel: User,
        inventoryAdjustmentModel: InventoryAdjustment,
      }),
    };
  }
  return runtime;
}
