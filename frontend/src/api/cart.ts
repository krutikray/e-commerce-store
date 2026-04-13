/**
 * @author Krutik Raythatha
 */
import { apiFetch } from './client';
import type { Cart, CreateCartResponse } from '../types';

export const createCart = () =>
  apiFetch<CreateCartResponse>('/api/cart', { method: 'POST' });

export const fetchCart = (cartId: string) =>
  apiFetch<Cart>(`/api/cart/${cartId}`);

export const addItem = (cartId: string, productId: string, quantity: number) =>
  apiFetch<Cart>(`/api/cart/${cartId}/items`, {
    method: 'POST',
    body: JSON.stringify({ productId, quantity }),
  });

export const removeItem = (cartId: string, productId: string) =>
  apiFetch<Cart>(`/api/cart/${cartId}/items/${productId}`, {
    method: 'DELETE',
  });
