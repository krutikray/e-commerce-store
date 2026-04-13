/**
 * Order routes.
 *
 * @author Krutik Raythatha
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import * as order from '../controllers/orderController';

const router = Router();

/** Checkout a cart. Body: { cartId, discountCode? }. */
router.post('/checkout', asyncHandler(order.checkout));

export { router as orderRoutes };
