/**
 * Express application setup.
 *
 * app.ts is kept separate from server.ts so the app can be imported by tests
 * without binding to a port. The error handler must be the LAST middleware
 * registered (after all routes) for Express to treat it as an error handler.
 *
 * @author Krutik Raythatha
 */

import express from 'express';
import { cartRoutes } from './routes/cartRoutes';
import { orderRoutes } from './routes/orderRoutes';
import { adminRoutes } from './routes/adminRoutes';
import { productRoutes } from './routes/productRoutes';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// Parse JSON request bodies.
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Health check — useful for smoke-testing the server is up.
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// ─── Error handler (must be last) ────────────────────────────────────────────
app.use(errorHandler);

export { app };
