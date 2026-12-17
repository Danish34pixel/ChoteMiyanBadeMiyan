import { Router } from 'express';
import { validateParams, validateQuery, validateRequest } from '../../../middlewares/validate-request.js';
import { customerAuth } from '../../auth/middlewares/customer-auth.js';
import { cancelMyOrder, getMyOrder, listMyOrders, placeOrder } from '../controllers/order.controller.js';
import { createOrderSchema, orderIdSchema, orderListQuerySchema } from '../validators/order.validator.js';

const router = Router();
router.use(customerAuth);
router.post('/', validateRequest(createOrderSchema), placeOrder);
router.get('/', validateQuery(orderListQuerySchema), listMyOrders);
router.get('/:orderId', validateParams(orderIdSchema), getMyOrder);
router.post('/:orderId/cancel', validateParams(orderIdSchema), cancelMyOrder);
export default router;
