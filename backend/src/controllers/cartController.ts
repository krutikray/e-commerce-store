/**
 * Cart controller — handles HTTP concerns for cart endpoints.
 *
 * Controllers are thin: they parse the request, delegate to the service layer,
 * and format the response. No business logic lives here.
 *
 * @author Krutik Raythatha
 */

import { Request, Response } from 'express';
import * as cartService from '../services/cartService';
import { store } from '../store/inMemoryStore';

/** POST /api/cart — create a new cart */
export async function createCart(req: Request, res: Response): Promise<void> {
  const cart = cartService.createCart();
  res.status(201).json({ cartId: cart.id });
}

/** GET /api/cart/:cartId — view cart with computed line totals */
export async function getCart(req: Request, res: Response): Promise<void> {
  const cart = cartService.getCart(req.params.cartId);
  res.json(formatCart(cart));
}

/** POST /api/cart/:cartId/items — add or increment a product */
export async function addItem(req: Request, res: Response): Promise<void> {
  const { productId, quantity } = req.body as { productId: unknown; quantity: unknown };

  if (!productId || typeof productId !== 'string') {
    res.status(400).json({ error: 'productId is required and must be a string' });
    return;
  }
  if (quantity === undefined || quantity === null) {
    res.status(400).json({ error: 'quantity is required' });
    return;
  }

  const cart = cartService.addItemToCart(
    req.params.cartId,
    productId,
    Number(quantity),
  );
  res.json(formatCart(cart));
}

/** DELETE /api/cart/:cartId/items/:productId — remove a product from cart */
export async function removeItem(req: Request, res: Response): Promise<void> {
  const cart = cartService.removeItemFromCart(
    req.params.cartId,
    req.params.productId,
  );
  res.json(formatCart(cart));
}

// ─── Response formatter ───────────────────────────────────────────────────────

/**
 * Enriches cart items with product name and computes line totals and subtotal.
 * Monetary values are returned in cents.
 */
function formatCart(cart: ReturnType<typeof cartService.getCart>) {
  const products = store.getProducts();
  const items = cart.items.map((item) => ({
    productId: item.productId,
    name: products.get(item.productId)?.name ?? 'Unknown',
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    lineTotal: item.unitPrice * item.quantity,
  }));

  return {
    cartId: cart.id,
    items,
    subtotal: cartService.computeCartSubtotal(cart),
    updatedAt: cart.updatedAt,
  };
}
