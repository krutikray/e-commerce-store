/**
 * Frontend type definitions mirroring backend domain models.
 * All monetary values are in cents.
 *
 * @author Krutik Raythatha
 */

// ── Domain types ──────────────────────────────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  /** Price in cents */
  price: number;
  stock: number;
}

/** Enriched cart item as returned by GET /api/cart */
export interface CartLineItem {
  productId: string;
  name: string;
  quantity: number;
  /** Unit price in cents, snapshotted at add-time */
  unitPrice: number;
  lineTotal: number;
}

export interface Cart {
  cartId: string;
  items: CartLineItem[];
  subtotal: number;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: number;
  items: CartLineItem[];
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  total: number;
  createdAt: string;
  message: string;
}

export interface DiscountCode {
  code: string;
  discountPercent: number;
  isUsed: boolean;
  createdForOrderNumber: number;
  usedInOrderId?: string;
  createdAt: string;
}

export interface StoreConfig {
  nthOrder: number;
  discountPercent: number;
}

export interface AdminStats {
  totalOrders: number;
  totalItemsPurchased: number;
  /** In cents */
  totalRevenue: number;
  /** In cents */
  totalDiscountsGiven: number;
  discountCodes: DiscountCode[];
}

// ── API response envelopes ────────────────────────────────────────────────────

export interface ProductsResponse {
  products: Product[];
}

export interface CreateCartResponse {
  cartId: string;
}

export interface GenerateDiscountResponse {
  code: string;
  discountPercent: number;
  createdForOrderNumber: number;
  createdAt: string;
  message: string;
}

export interface UpdateConfigResponse {
  message: string;
  config: StoreConfig;
}
