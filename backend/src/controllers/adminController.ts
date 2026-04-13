/**
 * Admin controller — handles HTTP concerns for admin endpoints.
 *
 * Endpoints:
 *   GET    /api/admin/config           — view current business config
 *   PATCH  /api/admin/config           — update nthOrder and/or discountPercent
 *   POST   /api/admin/discount/generate — generate discount code if condition met
 *   GET    /api/admin/stats            — aggregate store statistics
 *
 * @author Krutik Raythatha
 */

import { Request, Response } from 'express';
import * as discountService from '../services/discountService';
import { store } from '../store/inMemoryStore';

/** GET /api/admin/config */
export async function getConfig(_req: Request, res: Response): Promise<void> {
  res.json(store.getConfig());
}

/** PATCH /api/admin/config */
export async function updateConfig(req: Request, res: Response): Promise<void> {
  const { nthOrder, discountPercent } = req.body as {
    nthOrder: unknown;
    discountPercent: unknown;
  };

  const partial: { nthOrder?: number; discountPercent?: number } = {};
  if (nthOrder !== undefined) partial.nthOrder = Number(nthOrder);
  if (discountPercent !== undefined) partial.discountPercent = Number(discountPercent);

  if (Object.keys(partial).length === 0) {
    res.status(400).json({ error: 'Provide at least one of: nthOrder, discountPercent' });
    return;
  }

  const updated = discountService.updateConfig(partial);
  res.json({ message: 'Config updated successfully', config: updated });
}

/** POST /api/admin/discount/generate */
export async function generateDiscount(
  _req: Request,
  res: Response,
): Promise<void> {
  const code = discountService.generateDiscountCode();
  res.status(201).json({
    code: code.code,
    discountPercent: code.discountPercent,
    createdForOrderNumber: code.createdForOrderNumber,
    createdAt: code.createdAt,
    message: `Discount code generated for order #${code.createdForOrderNumber}`,
  });
}

/** GET /api/admin/stats */
export async function getStats(_req: Request, res: Response): Promise<void> {
  res.json(discountService.getStats());
}
