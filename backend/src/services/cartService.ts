/**
 * Cart service - all business logic for cart management.
 *
 * Services are pure functions that operate on the store and throw AppError
 * for domain-level errors. They have no knowledge of HTTP (no req/res).
 * This makes them independently testable without standing up Express.
 *
 * @author Krutik Raythatha
 */

import { v4 as uuidv4 } from 'uuid';
import { store } from '../store/inMemoryStore';
import { AppError } from '../middleware/errorHandler';
import { Cart, CartItem } from '../models/types';

/**
 * Creates a new empty cart and persists it in the store.
 *
 * @returns The newly created cart.
 */
export function createCart(): Cart {
  const cart: Cart = {
    id: uuidv4(),
    items: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  store.getCarts().set(cart.id, cart);
  return cart;
}

/**
 * Retrieves a cart by its ID.
 *
 * @throws {AppError} 404 if the cart does not exist.
 */
export function getCart(cartId: string): Cart {
  const cart = store.getCarts().get(cartId);
  if (!cart) throw new AppError('Cart not found', 404);
  return cart;
}

/**
 * Adds a product to a cart or increments the quantity if it is already present.
 *
 * Rules:
 * - Quantity must be a positive integer.
 * - Product must exist in the store.
 * - Requested quantity (existing + new) must not exceed available stock.
 *   Stock is checked against current inventory, not reserved - acceptable for
 *   this in-memory assignment where there is no concurrent access.
 *
 * @throws {AppError} 400 if quantity is invalid or stock is insufficient.
 * @throws {AppError} 404 if the cart or product does not exist.
 * @returns The updated cart.
 */
export function addItemToCart(
  cartId: string,
  productId: string,
  quantity: number,
): Cart {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new AppError('quantity must be a positive integer', 400);
  }

  const cart = getCart(cartId); // throws 404 if missing
  const product = store.getProducts().get(productId);
  if (!product) throw new AppError('Product not found', 404);

  // Find existing line item for this product, if any.
  const existing = cart.items.find((i) => i.productId === productId);
  const newQuantity = (existing?.quantity ?? 0) + quantity;

  if (newQuantity > product.stock) {
    throw new AppError(
      `Insufficient stock. Requested ${newQuantity}, available ${product.stock}`,
      400,
    );
  }

  if (existing) {
    // Increment in place - preserves the original unitPrice snapshot.
    existing.quantity = newQuantity;
  } else {
    // Snapshot the price at add-time so subsequent price changes don't
    // silently alter the cart total.
    const item: CartItem = {
      productId,
      quantity,
      unitPrice: product.price,
    };
    cart.items.push(item);
  }

  cart.updatedAt = new Date();
  return cart;
}

/**
 * Removes a specific product from a cart.
 *
 * @throws {AppError} 404 if the cart or item does not exist in the cart.
 * @returns The updated cart.
 */
export function removeItemFromCart(cartId: string, productId: string): Cart {
  const cart = getCart(cartId);
  const index = cart.items.findIndex((i) => i.productId === productId);
  if (index === -1) throw new AppError('Item not found in cart', 404);

  cart.items.splice(index, 1);
  cart.updatedAt = new Date();
  return cart;
}

/**
 * Computes the cart subtotal (sum of unitPrice × quantity for all items).
 * Returns a value in cents.
 */
export function computeCartSubtotal(cart: Cart): number {
  return cart.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}
