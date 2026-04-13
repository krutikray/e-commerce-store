/**
 * Application configuration.
 *
 * Server-level settings (port) live here.
 * Business-level settings (nthOrder, discountPercent) live in the in-memory
 * store so they can be updated at runtime via the admin config API without
 * requiring a restart or redeployment.
 *
 * @author Krutik Raythatha
 */

export const config = {
  PORT: parseInt(process.env.PORT ?? '3000', 10),

  /** Default discount business config — seeded into the store on startup. */
  DEFAULTS: {
    NTH_ORDER: 5,
    DISCOUNT_PERCENT: 10,
  },

  /** Products seeded into the store on startup. All prices are in cents. */
  SEED_PRODUCTS: [
    { id: 'p1', name: 'Wireless Headphones', price: 7999, stock: 50 },
    { id: 'p2', name: 'Mechanical Keyboard', price: 12999, stock: 30 },
    { id: 'p3', name: 'USB-C Hub', price: 3499, stock: 100 },
    { id: 'p4', name: 'Webcam HD', price: 5999, stock: 25 },
    { id: 'p5', name: 'Mouse Pad XL', price: 1999, stock: 200 },
  ],
};
