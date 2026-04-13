/**
 * Order controller - handles HTTP concerns for the checkout endpoint.
 *
 * @author Krutik Raythatha
 */

import { Request, Response } from 'express';
import * as orderService from '../services/orderService';

/** POST /api/orders/checkout - checkout a cart and place an order */
export async function checkout(req: Request, res: Response): Promise<void> {
  const { cartId, discountCode } = req.body as {
    cartId: unknown;
    discountCode: unknown;
  };

  if (!cartId || typeof cartId !== 'string') {
    res.status(400).json({ error: 'cartId is required and must be a string' });
    return;
  }

  const order = orderService.checkout(
    cartId,
    typeof discountCode === 'string' ? discountCode : undefined,
  );

  res.status(201).json({
    orderId: order.id,
    orderNumber: order.orderNumber,
    items: order.items,
    subtotal: order.subtotal,
    discountCode: order.discountCode ?? null,
    discountAmount: order.discountAmount,
    total: order.total,
    createdAt: order.createdAt,
    message: 'Order placed successfully',
  });
}
