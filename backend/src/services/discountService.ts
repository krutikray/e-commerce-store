/**
 * Discount service - business logic for discount code generation and stats.
 *
 * Design decisions implemented here:
 *
 * 1. EXPLICIT ADMIN PULL: Discount codes are NOT auto-generated at checkout.
 *    The admin must call the generate endpoint after a qualifying Nth order.
 *    This keeps checkout single-responsibility and gives the admin control.
 *
 * 2. RUNTIME CONFIG: Both nthOrder and discountPercent are stored in the
 *    in-memory store (not env vars) and can be updated via the admin config
 *    API without restarting the server.
 *
 * 3. CODE FORMAT: "SAVE{percent}-{4 random hex chars uppercase}" - human-
 *    readable, distinct per generation, no external library needed.
 *
 * @author Krutik Raythatha
 */

import { randomBytes } from 'crypto';
import { store } from '../store/inMemoryStore';
import { AppError } from '../middleware/errorHandler';
import { DiscountCode, StoreConfig } from '../models/types';

/**
 * Generates a discount code if the last completed order is the Nth qualifying
 * order. Idempotency guard: a second call for the same Nth order returns an
 * error rather than generating a duplicate code.
 *
 * @throws {AppError} 400 - no orders placed yet.
 * @throws {AppError} 409 - condition not met, or code already generated.
 * @returns The newly created DiscountCode.
 */
export function generateDiscountCode(): DiscountCode {
  const orders = store.getOrders();
  const { nthOrder, discountPercent } = store.getConfig();

  if (orders.length === 0) {
    throw new AppError('No orders placed yet', 400);
  }

  const lastOrderNumber = orders.length;

  if (lastOrderNumber % nthOrder !== 0) {
    const nextQualifying = Math.ceil(lastOrderNumber / nthOrder) * nthOrder;
    throw new AppError(
      `Condition not met: last order is #${lastOrderNumber}. ` +
        `Next qualifying order is #${nextQualifying}`,
      409,
    );
  }

  // Idempotency guard - prevent double-generating for the same Nth order.
  const alreadyExists = Array.from(store.getDiscountCodes().values()).find(
    (c) => c.createdForOrderNumber === lastOrderNumber,
  );
  if (alreadyExists) {
    throw new AppError(
      `A discount code (${alreadyExists.code}) was already generated for order #${lastOrderNumber}`,
      409,
    );
  }

  const code = buildCodeString(discountPercent);
  const discountCode: DiscountCode = {
    code,
    discountPercent,
    isUsed: false,
    createdForOrderNumber: lastOrderNumber,
    createdAt: new Date(),
  };

  store.getDiscountCodes().set(code, discountCode);
  return discountCode;
}

/**
 * Returns aggregate store statistics for the admin dashboard.
 */
export function getStats() {
  const orders = store.getOrders();

  const totalItemsPurchased = orders.reduce(
    (sum, order) => sum + order.items.reduce((s, i) => s + i.quantity, 0),
    0,
  );
  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const totalDiscountsGiven = orders.reduce(
    (sum, order) => sum + order.discountAmount,
    0,
  );

  return {
    totalOrders: orders.length,
    totalItemsPurchased,
    /** Total revenue in cents (sum of order.total - i.e., after discounts). */
    totalRevenue,
    /** Total amount discounted across all orders, in cents. */
    totalDiscountsGiven,
    discountCodes: Array.from(store.getDiscountCodes().values()),
  };
}

/**
 * Updates the runtime business configuration (nthOrder and/or discountPercent).
 * Both fields must be positive integers when provided.
 *
 * @throws {AppError} 400 - invalid values.
 * @returns The updated config.
 */
export function updateConfig(partial: Partial<StoreConfig>): StoreConfig {
  const { nthOrder, discountPercent } = partial;

  if (nthOrder !== undefined) {
    if (!Number.isInteger(nthOrder) || nthOrder < 1) {
      throw new AppError('nthOrder must be a positive integer', 400);
    }
  }
  if (discountPercent !== undefined) {
    if (
      !Number.isInteger(discountPercent) ||
      discountPercent < 1 ||
      discountPercent > 100
    ) {
      throw new AppError('discountPercent must be an integer between 1 and 100', 400);
    }
  }

  return store.setConfig(partial);
}

// ─── Private helpers ──────────────────────────────────────────────────────────

/**
 * Builds a human-readable discount code string.
 * Format: SAVE{percent}-{4 random uppercase hex chars}
 * Example: SAVE10-A3F9
 */
function buildCodeString(discountPercent: number): string {
  const suffix = randomBytes(2).toString('hex').toUpperCase();
  return `SAVE${discountPercent}-${suffix}`;
}
