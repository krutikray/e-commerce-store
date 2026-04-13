/**
 * Unit tests for orderService (checkout flow).
 *
 * @author Krutik Raythatha
 */

import { store } from '../src/store/inMemoryStore';
import { createCart, addItemToCart } from '../src/services/cartService';
import { checkout } from '../src/services/orderService';
import { AppError } from '../src/middleware/errorHandler';
import { DiscountCode } from '../src/models/types';

beforeEach(() => store.reset());

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Creates a cart with p1 (2×7999 = 15998 cents) and p3 (1×3499 = 3499 cents). */
function makePopulatedCart(): string {
  const { id } = createCart();
  addItemToCart(id, 'p1', 2);
  addItemToCart(id, 'p3', 1);
  return id;
}

/** Seeds a valid unused discount code directly into the store. */
function seedDiscountCode(
  code: string,
  discountPercent: number,
  createdForOrderNumber: number,
  isUsed = false,
): void {
  const dc: DiscountCode = {
    code,
    discountPercent,
    isUsed,
    createdForOrderNumber,
    createdAt: new Date(),
  };
  store.getDiscountCodes().set(code, dc);
}

// ─── Basic checkout ───────────────────────────────────────────────────────────

describe('checkout - basic flow', () => {
  it('creates an order with correct subtotal, zero discount, and total', () => {
    const cartId = makePopulatedCart();
    const order = checkout(cartId);
    // p1×2 = 15998, p3×1 = 3499 → subtotal = 19497
    expect(order.subtotal).toBe(19497);
    expect(order.discountAmount).toBe(0);
    expect(order.total).toBe(19497);
  });

  it('assigns sequential orderNumbers starting at 1', () => {
    const o1 = checkout(makePopulatedCart());
    const o2 = checkout(makePopulatedCart());
    const o3 = checkout(makePopulatedCart());
    expect(o1.orderNumber).toBe(1);
    expect(o2.orderNumber).toBe(2);
    expect(o3.orderNumber).toBe(3);
  });

  it('persists the order in the store', () => {
    const cartId = makePopulatedCart();
    const order = checkout(cartId);
    expect(store.getOrders()).toHaveLength(1);
    expect(store.getOrders()[0].id).toBe(order.id);
  });

  it('deletes the cart after successful checkout', () => {
    const cartId = makePopulatedCart();
    checkout(cartId);
    expect(store.getCarts().has(cartId)).toBe(false);
  });

  it('decrements product stock by the purchased quantity', () => {
    const cartId = makePopulatedCart();
    const stockBefore = store.getProducts().get('p1')!.stock; // 50
    checkout(cartId);
    expect(store.getProducts().get('p1')!.stock).toBe(stockBefore - 2);
  });

  it('deep-copies items so later cart changes do not mutate the order', () => {
    const cartId = makePopulatedCart();
    const order = checkout(cartId);
    // The cart is deleted after checkout, but the order should still have items.
    expect(order.items).toHaveLength(2);
  });
});

// ─── Discount code ────────────────────────────────────────────────────────────

describe('checkout - discount code', () => {
  it('applies a valid 10% discount code correctly (floor cents)', () => {
    seedDiscountCode('SAVE10-AA', 10, 1);
    const cartId = makePopulatedCart();
    const order = checkout(cartId, 'SAVE10-AA');
    // subtotal = 19497, 10% = 1949.7 → floor = 1949
    expect(order.discountAmount).toBe(1949);
    expect(order.total).toBe(19497 - 1949);
    expect(order.discountCode).toBe('SAVE10-AA');
  });

  it('trims and uppercases the discount code input', () => {
    seedDiscountCode('SAVE10-AA', 10, 1);
    const cartId = makePopulatedCart();
    const order = checkout(cartId, '  save10-aa  ');
    expect(order.discountCode).toBe('SAVE10-AA');
  });

  it('marks the code as used after checkout', () => {
    seedDiscountCode('SAVE10-BB', 10, 1);
    const cartId = makePopulatedCart();
    checkout(cartId, 'SAVE10-BB');
    expect(store.getDiscountCodes().get('SAVE10-BB')!.isUsed).toBe(true);
  });

  it('stores the orderId on the used code', () => {
    seedDiscountCode('SAVE10-CC', 10, 1);
    const cartId = makePopulatedCart();
    const order = checkout(cartId, 'SAVE10-CC');
    expect(store.getDiscountCodes().get('SAVE10-CC')!.usedInOrderId).toBe(order.id);
  });

  it('throws AppError 400 for an unknown discount code', () => {
    const cartId = makePopulatedCart();
    expect(() => checkout(cartId, 'INVALID-CODE')).toThrow(
      expect.objectContaining({ statusCode: 400, message: 'Invalid discount code' }),
    );
  });

  it('throws AppError 400 for an already-used discount code', () => {
    seedDiscountCode('SAVE10-DD', 10, 1, true); // isUsed = true
    const cartId = makePopulatedCart();
    expect(() => checkout(cartId, 'SAVE10-DD')).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('does not apply a discount when no code is provided', () => {
    const cartId = makePopulatedCart();
    const order = checkout(cartId);
    expect(order.discountAmount).toBe(0);
    expect(order.discountCode).toBeUndefined();
  });
});

// ─── Edge cases ───────────────────────────────────────────────────────────────

describe('checkout - edge cases', () => {
  it('throws AppError 400 for an empty cart', () => {
    const { id } = createCart(); // empty
    expect(() => checkout(id)).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 404 for a non-existent cart id', () => {
    expect(() => checkout('ghost-cart')).toThrow(
      expect.objectContaining({ statusCode: 404 }),
    );
  });

  it('prevents using the same discount code twice across two checkouts', () => {
    seedDiscountCode('SAVE10-EE', 10, 1);
    checkout(makePopulatedCart(), 'SAVE10-EE');
    expect(() => checkout(makePopulatedCart(), 'SAVE10-EE')).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });
});
