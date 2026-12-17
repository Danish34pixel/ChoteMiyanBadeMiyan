import { Router } from 'express';
import { validateRequest } from '../../../middlewares/validate-request.js';
import { validateCart } from '../../orders/controllers/order.controller.js';
import { cartValidateSchema } from '../../orders/validators/order.validator.js';

const router = Router();
router.post('/validate', validateRequest(cartValidateSchema), validateCart);
export default router;
