/**
 * @author Krutik Raythatha
 */
import { apiFetch } from './client';
import type { Order } from '../types';

export const checkout = (cartId: string, discountCode?: string) =>
  apiFetch<Order>('/api/orders/checkout', {
    method: 'POST',
    body: JSON.stringify({
      cartId,
      ...(discountCode ? { discountCode } : {}),
    }),
  });
