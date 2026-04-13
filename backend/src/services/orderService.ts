/**
 * Order service - business logic for the checkout flow.
 *
 * Checkout is the most critical write path:
 *   1. Validate cart and optional discount code.
 *   2. Compute totals with integer-cent arithmetic to avoid float issues.
 *   3. Persist the order, mark the discount code used, and consume the cart.
 *
 * All monetary values are in cents throughout (e.g. 7999 = $79.99).
 *
 * @author Krutik Raythatha
 */

import { v4 as uuidv4 } from 'uuid';
import { store } from '../store/inMemoryStore';
import { AppError } from '../middleware/errorHandler';
import { Order } from '../models/types';
import { computeCartSubtotal, getCart } from './cartService';

/**
 * Checkout a cart and produce a completed order.
 *
 * @param cartId       The cart to check out. The cart is deleted on success.
 * @param discountCode Optional discount code to apply.
 * @throws {AppError} 404 - cart not found.
 * @throws {AppError} 400 - cart is empty, or discount code is invalid/used.
 * @returns The completed Order.
 */
export function checkout(cartId: string, discountCode?: string): Order {
  const cart = getCart(cartId); // throws 404 if missing

  if (cart.items.length === 0) {
    throw new AppError('Cannot checkout an empty cart', 400);
  }

  // ── Discount code validation ────────────────────────────────────────────────
  let discountAmount = 0;
  let discountPercent = 0;
  let appliedCode: string | undefined;

  if (discountCode) {
    const code = store.getDiscountCodes().get(discountCode.trim().toUpperCase());
    if (!code) {
      throw new AppError('Invalid discount code', 400);
    }
    if (code.isUsed) {
      throw new AppError('Discount code has already been used', 400);
    }
    discountPercent = code.discountPercent;
    appliedCode = code.code;
  }

  // ── Totals ──────────────────────────────────────────────────────────────────
  const subtotal = computeCartSubtotal(cart);

  // Math.floor ensures we always discount whole cents (never over-discount).
  if (discountPercent > 0) {
    discountAmount = Math.floor((subtotal * discountPercent) / 100);
  }

  const total = subtotal - discountAmount;

  // ── Build order ─────────────────────────────────────────────────────────────
  // Determine orderNumber before push; orders.length is the current count.
  const orders = store.getOrders();
  const orderNumber = orders.length + 1;

  const order: Order = {
    id: uuidv4(),
    orderNumber,
    // Deep copy items so future cart changes don't mutate the order record.
    items: cart.items.map((i) => ({ ...i })),
    subtotal,
    discountCode: appliedCode,
    discountAmount,
    total,
    createdAt: new Date(),
  };

  // ── Persist side-effects (all-or-nothing in this synchronous context) ────────
  orders.push(order);

  if (appliedCode) {
    const code = store.getDiscountCodes().get(appliedCode)!;
    code.isUsed = true;
    code.usedInOrderId = order.id;
  }

  // Decrement stock for each purchased item.
  for (const item of order.items) {
    const product = store.getProducts().get(item.productId);
    if (product) {
      product.stock -= item.quantity;
    }
  }

  // Cart is consumed on successful checkout.
  store.getCarts().delete(cartId);

  return order;
}
