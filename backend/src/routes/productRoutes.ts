/**
 * Product routes - read-only product catalog.
 *
 * @author Krutik Raythatha
 */

import { Router, Request, Response } from 'express';
import { store } from '../store/inMemoryStore';

const router = Router();

/** GET /api/products - list all available products */
router.get('/', (_req: Request, res: Response) => {
  const products = Array.from(store.getProducts().values());
  res.json({ products });
});

export { router as productRoutes };
