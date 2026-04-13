/**
 * In-memory store — single source of truth for all runtime data.
 *
 * Implemented as a class singleton so the same instance is shared across all
 * service imports. This avoids module-level mutable globals scattered around
 * the codebase while keeping the in-memory approach simple and explicit.
 *
 * The `reset()` method re-initialises state and is used by tests in
 * `beforeEach` to guarantee isolation between test cases.
 *
 * @author Krutik Raythatha
 */

import { Cart, DiscountCode, Order, Product, StoreConfig, StoreState } from '../models/types';
import { config } from '../config';

class InMemoryStore {
  private state!: StoreState;

  constructor() {
    this.initialise();
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private initialise(): void {
    this.state = {
      products: new Map<string, Product>(),
      carts: new Map<string, Cart>(),
      orders: [],
      discountCodes: new Map<string, DiscountCode>(),
      config: {
        nthOrder: config.DEFAULTS.NTH_ORDER,
        discountPercent: config.DEFAULTS.DISCOUNT_PERCENT,
      },
    };
    this.seedProducts();
  }

  private seedProducts(): void {
    for (const p of config.SEED_PRODUCTS) {
      this.state.products.set(p.id, { ...p });
    }
  }

  // ─── Public getters ──────────────────────────────────────────────────────────

  /** Live reference to the products map. */
  getProducts(): Map<string, Product> {
    return this.state.products;
  }

  /** Live reference to the carts map. */
  getCarts(): Map<string, Cart> {
    return this.state.carts;
  }

  /**
   * Live reference to the orders array.
   * `orders.length` is the total order count at any point in time.
   */
  getOrders(): Order[] {
    return this.state.orders;
  }

  /** Live reference to the discount codes map, keyed by code string. */
  getDiscountCodes(): Map<string, DiscountCode> {
    return this.state.discountCodes;
  }

  /** Current business configuration (nthOrder, discountPercent). */
  getConfig(): StoreConfig {
    return this.state.config;
  }

  /**
   * Partially update business configuration.
   * Only the fields provided in `partial` are overwritten.
   */
  setConfig(partial: Partial<StoreConfig>): StoreConfig {
    this.state.config = { ...this.state.config, ...partial };
    return this.state.config;
  }

  // ─── Test utility ────────────────────────────────────────────────────────────

  /**
   * Resets all state and re-seeds products.
   * Intended for use in test `beforeEach` blocks only.
   * Do NOT call this in production code paths.
   */
  reset(): void {
    this.initialise();
  }
}

/** Singleton store instance — import this in services, never construct a new one. */
export const store = new InMemoryStore();
