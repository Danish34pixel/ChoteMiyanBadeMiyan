import { Router } from 'express';
import { validateParams, validateQuery, validateRequest } from '../../../middlewares/validate-request.js';
import { adminAuth } from '../../auth/middlewares/admin-auth.js';
import { getAdminOrder, listAdminOrders, updateAdminOrderStatus } from '../controllers/order.controller.js';
import { orderIdSchema, orderListQuerySchema, orderStatusSchema } from '../validators/order.validator.js';

const router = Router();
router.use(adminAuth);
router.get('/', validateQuery(orderListQuerySchema), listAdminOrders);
router.get('/:orderId', validateParams(orderIdSchema), getAdminOrder);
router.patch('/:orderId/status', validateParams(orderIdSchema), validateRequest(orderStatusSchema), updateAdminOrderStatus);
export default router;
