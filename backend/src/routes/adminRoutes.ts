/**
 * Admin routes.
 *
 * @author Krutik Raythatha
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import * as admin from '../controllers/adminController';

const router = Router();

/** Get current business configuration (nthOrder, discountPercent). */
router.get('/config', asyncHandler(admin.getConfig));

/** Update business configuration. Body: { nthOrder?, discountPercent? }. */
router.patch('/config', asyncHandler(admin.updateConfig));

/** Generate a discount code if the last order was the Nth qualifying order. */
router.post('/discount/generate', asyncHandler(admin.generateDiscount));

/** Get aggregate stats: items sold, revenue, discounts given, codes list. */
router.get('/stats', asyncHandler(admin.getStats));

export { router as adminRoutes };
