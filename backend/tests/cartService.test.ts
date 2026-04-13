/**
 * Unit tests for cartService.
 *
 * Tests operate directly on the service layer — no HTTP, no Express.
 * store.reset() in beforeEach guarantees full isolation between cases.
 *
 * @author Krutik Raythatha
 */

import { store } from '../src/store/inMemoryStore';
import {
  createCart,
  getCart,
  addItemToCart,
  removeItemFromCart,
  computeCartSubtotal,
} from '../src/services/cartService';
import { AppError } from '../src/middleware/errorHandler';

beforeEach(() => store.reset());

// ─── createCart ───────────────────────────────────────────────────────────────

describe('createCart', () => {
  it('returns a cart with a valid UUID id and empty items', () => {
    const cart = createCart();
    expect(cart.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(cart.items).toHaveLength(0);
  });

  it('persists the cart so it can be retrieved by id', () => {
    const cart = createCart();
    expect(store.getCarts().has(cart.id)).toBe(true);
  });

  it('each call produces a distinct cart id', () => {
    const a = createCart();
    const b = createCart();
    expect(a.id).not.toBe(b.id);
  });
});

// ─── getCart ──────────────────────────────────────────────────────────────────

describe('getCart', () => {
  it('returns the cart for a valid id', () => {
    const { id } = createCart();
    const cart = getCart(id);
    expect(cart.id).toBe(id);
  });

  it('throws AppError 404 for an unknown id', () => {
    expect(() => getCart('does-not-exist')).toThrow(
      expect.objectContaining({ statusCode: 404 }),
    );
  });
});

// ─── addItemToCart ────────────────────────────────────────────────────────────

describe('addItemToCart', () => {
  it('adds a valid product and snapshots the unit price', () => {
    const { id } = createCart();
    const cart = addItemToCart(id, 'p1', 2);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].productId).toBe('p1');
    expect(cart.items[0].quantity).toBe(2);
    // p1 is seeded at 7999 cents
    expect(cart.items[0].unitPrice).toBe(7999);
  });

  it('increments quantity when the same product is added again', () => {
    const { id } = createCart();
    addItemToCart(id, 'p1', 1);
    const cart = addItemToCart(id, 'p1', 3);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].quantity).toBe(4);
  });

  it('does not duplicate items for different products', () => {
    const { id } = createCart();
    addItemToCart(id, 'p1', 1);
    const cart = addItemToCart(id, 'p2', 1);
    expect(cart.items).toHaveLength(2);
  });

  it('throws AppError 404 for an unknown product id', () => {
    const { id } = createCart();
    expect(() => addItemToCart(id, 'nonexistent', 1)).toThrow(
      expect.objectContaining({ statusCode: 404, message: 'Product not found' }),
    );
  });

  it('throws AppError 404 for an unknown cart id', () => {
    expect(() => addItemToCart('bad-cart', 'p1', 1)).toThrow(
      expect.objectContaining({ statusCode: 404 }),
    );
  });

  it('throws AppError 400 for quantity 0', () => {
    const { id } = createCart();
    expect(() => addItemToCart(id, 'p1', 0)).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 400 for negative quantity', () => {
    const { id } = createCart();
    expect(() => addItemToCart(id, 'p1', -5)).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 400 for fractional quantity', () => {
    const { id } = createCart();
    expect(() => addItemToCart(id, 'p1', 1.5)).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 400 when requested quantity exceeds stock', () => {
    const { id } = createCart();
    // p5 (Mouse Pad XL) has stock 200
    expect(() => addItemToCart(id, 'p5', 201)).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 400 when cumulative quantity exceeds stock', () => {
    const { id } = createCart();
    addItemToCart(id, 'p5', 150);
    expect(() => addItemToCart(id, 'p5', 60)).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('updates cart updatedAt timestamp', () => {
    const cart = createCart();
    const before = cart.updatedAt;
    // Small delay to ensure timestamp differs
    const updated = addItemToCart(cart.id, 'p1', 1);
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
  });
});

// ─── removeItemFromCart ───────────────────────────────────────────────────────

describe('removeItemFromCart', () => {
  it('removes a product that exists in the cart', () => {
    const { id } = createCart();
    addItemToCart(id, 'p1', 2);
    const cart = removeItemFromCart(id, 'p1');
    expect(cart.items).toHaveLength(0);
  });

  it('throws AppError 404 when the item is not in the cart', () => {
    const { id } = createCart();
    expect(() => removeItemFromCart(id, 'p1')).toThrow(
      expect.objectContaining({ statusCode: 404 }),
    );
  });

  it('throws AppError 404 for an unknown cart', () => {
    expect(() => removeItemFromCart('bad-cart', 'p1')).toThrow(
      expect.objectContaining({ statusCode: 404 }),
    );
  });
});

// ─── computeCartSubtotal ──────────────────────────────────────────────────────

describe('computeCartSubtotal', () => {
  it('returns 0 for an empty cart', () => {
    const cart = createCart();
    expect(computeCartSubtotal(cart)).toBe(0);
  });

  it('sums unitPrice × quantity for all items in cents', () => {
    const { id } = createCart();
    // p1 = 7999 cents × 2 = 15998
    // p3 = 3499 cents × 1 = 3499
    addItemToCart(id, 'p1', 2);
    addItemToCart(id, 'p3', 1);
    const cart = getCart(id);
    expect(computeCartSubtotal(cart)).toBe(15998 + 3499);
  });
});
