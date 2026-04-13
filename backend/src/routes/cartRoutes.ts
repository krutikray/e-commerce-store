/**
 * Cart routes.
 *
 * @author Krutik Raythatha
 */

import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import * as cart from '../controllers/cartController';

const router = Router();

/** Create a new cart. Returns { cartId }. */
router.post('/', asyncHandler(cart.createCart));

/** View a cart with line totals and subtotal. */
router.get('/:cartId', asyncHandler(cart.getCart));

/** Add (or increment) a product in the cart. Body: { productId, quantity }. */
router.post('/:cartId/items', asyncHandler(cart.addItem));

/** Remove a specific product from the cart. */
router.delete('/:cartId/items/:productId', asyncHandler(cart.removeItem));

export { router as cartRoutes };
