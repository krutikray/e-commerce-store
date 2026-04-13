/**
 * @author Krutik Raythatha
 */
import { apiFetch } from './client';
import type { ProductsResponse } from '../types';

export const fetchProducts = () =>
  apiFetch<ProductsResponse>('/api/products');
