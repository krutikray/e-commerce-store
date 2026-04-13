/**
 * Unit tests for discountService (code generation, stats, config).
 *
 * @author Krutik Raythatha
 */

import { store } from '../src/store/inMemoryStore';
import { createCart, addItemToCart } from '../src/services/cartService';
import { checkout } from '../src/services/orderService';
import {
  generateDiscountCode,
  getStats,
  updateConfig,
} from '../src/services/discountService';
import { AppError } from '../src/middleware/errorHandler';

beforeEach(() => store.reset());

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Places N orders with a single p1 item each. */
function placeOrders(n: number): void {
  for (let i = 0; i < n; i++) {
    const { id } = createCart();
    addItemToCart(id, 'p1', 1);
    checkout(id);
  }
}

// ─── generateDiscountCode ─────────────────────────────────────────────────────

describe('generateDiscountCode', () => {
  it('throws AppError 400 when no orders have been placed', () => {
    expect(() => generateDiscountCode()).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 409 when last order is not the Nth (default N=5)', () => {
    placeOrders(3);
    expect(() => generateDiscountCode()).toThrow(
      expect.objectContaining({ statusCode: 409 }),
    );
  });

  it('throws AppError 409 when last order is 1 short of Nth', () => {
    placeOrders(4); // N=5, so order #4 doesn't qualify
    expect(() => generateDiscountCode()).toThrow(
      expect.objectContaining({ statusCode: 409 }),
    );
  });

  it('succeeds when the last order IS the Nth (order #5 with default N=5)', () => {
    placeOrders(5);
    const code = generateDiscountCode();
    expect(code).toBeDefined();
    expect(code.createdForOrderNumber).toBe(5);
    expect(code.isUsed).toBe(false);
  });

  it('generated code matches format SAVE{percent}-XXXX', () => {
    placeOrders(5);
    const { nthOrder: _, discountPercent } = store.getConfig();
    const code = generateDiscountCode();
    // Default discountPercent = 10 → SAVE10-XXXX
    const pattern = new RegExp(`^SAVE${discountPercent}-[0-9A-F]{4}$`);
    expect(code.code).toMatch(pattern);
  });

  it('stores the code in the discount codes map', () => {
    placeOrders(5);
    const code = generateDiscountCode();
    expect(store.getDiscountCodes().has(code.code)).toBe(true);
  });

  it('throws AppError 409 if a code was already generated for the same Nth order', () => {
    placeOrders(5);
    generateDiscountCode(); // first call succeeds
    expect(() => generateDiscountCode()).toThrow(
      expect.objectContaining({ statusCode: 409 }),
    );
  });

  it('succeeds again at the 2×Nth order (order #10)', () => {
    placeOrders(5);
    generateDiscountCode(); // qualifies for order #5
    placeOrders(5);          // now at order #10
    const code = generateDiscountCode();
    expect(code.createdForOrderNumber).toBe(10);
  });

  it('uses the runtime discountPercent from store config in the generated code', () => {
    store.setConfig({ discountPercent: 20 });
    placeOrders(5);
    const code = generateDiscountCode();
    expect(code.discountPercent).toBe(20);
    expect(code.code).toMatch(/^SAVE20-/);
  });

  it('respects a custom nthOrder set in config (N=3)', () => {
    store.setConfig({ nthOrder: 3 });
    placeOrders(3);
    const code = generateDiscountCode();
    expect(code.createdForOrderNumber).toBe(3);
  });
});

// ─── getStats ─────────────────────────────────────────────────────────────────

describe('getStats', () => {
  it('returns zero values for an empty store', () => {
    const stats = getStats();
    expect(stats.totalOrders).toBe(0);
    expect(stats.totalItemsPurchased).toBe(0);
    expect(stats.totalRevenue).toBe(0);
    expect(stats.totalDiscountsGiven).toBe(0);
    expect(stats.discountCodes).toHaveLength(0);
  });

  it('counts total items purchased across multiple orders', () => {
    // Each order has 1× p1
    placeOrders(3);
    const stats = getStats();
    expect(stats.totalItemsPurchased).toBe(3);
  });

  it('computes correct revenue (sum of order.total after discounts)', () => {
    // p1 = 7999 cents, 2 orders
    placeOrders(2);
    const stats = getStats();
    expect(stats.totalRevenue).toBe(7999 * 2);
  });

  it('tracks discounts given when a code is applied', () => {
    placeOrders(5);
    generateDiscountCode(); // creates a SAVE10-XXXX code
    // Retrieve the generated code string
    const code = Array.from(store.getDiscountCodes().values())[0].code;

    const { id } = createCart();
    addItemToCart(id, 'p1', 2); // subtotal = 15998, 10% off = 1599
    checkout(id, code);

    const stats = getStats();
    expect(stats.totalDiscountsGiven).toBe(1599);
  });

  it('lists all discount codes including unused ones', () => {
    placeOrders(5);
    generateDiscountCode();
    const stats = getStats();
    expect(stats.discountCodes).toHaveLength(1);
    expect(stats.discountCodes[0].isUsed).toBe(false);
  });

  it('reflects used codes in stats after checkout', () => {
    placeOrders(5);
    generateDiscountCode();
    const code = Array.from(store.getDiscountCodes().values())[0].code;

    const { id } = createCart();
    addItemToCart(id, 'p1', 1);
    checkout(id, code);

    const stats = getStats();
    expect(stats.discountCodes[0].isUsed).toBe(true);
  });
});

// ─── updateConfig ─────────────────────────────────────────────────────────────

describe('updateConfig', () => {
  it('updates nthOrder successfully', () => {
    const updated = updateConfig({ nthOrder: 3 });
    expect(updated.nthOrder).toBe(3);
    expect(store.getConfig().nthOrder).toBe(3);
  });

  it('updates discountPercent successfully', () => {
    const updated = updateConfig({ discountPercent: 25 });
    expect(updated.discountPercent).toBe(25);
  });

  it('updates both fields at once', () => {
    const updated = updateConfig({ nthOrder: 10, discountPercent: 15 });
    expect(updated.nthOrder).toBe(10);
    expect(updated.discountPercent).toBe(15);
  });

  it('throws AppError 400 for nthOrder = 0', () => {
    expect(() => updateConfig({ nthOrder: 0 })).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 400 for negative nthOrder', () => {
    expect(() => updateConfig({ nthOrder: -1 })).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 400 for discountPercent = 0', () => {
    expect(() => updateConfig({ discountPercent: 0 })).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 400 for discountPercent > 100', () => {
    expect(() => updateConfig({ discountPercent: 101 })).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('throws AppError 400 for fractional nthOrder', () => {
    expect(() => updateConfig({ nthOrder: 2.5 })).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });
});
