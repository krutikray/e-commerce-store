/**
 * @author Krutik Raythatha
 */
import { apiFetch } from './client';
import type {
  StoreConfig,
  AdminStats,
  GenerateDiscountResponse,
  UpdateConfigResponse,
} from '../types';

export const fetchConfig = () =>
  apiFetch<StoreConfig>('/api/admin/config');

export const updateConfig = (partial: Partial<StoreConfig>) =>
  apiFetch<UpdateConfigResponse>('/api/admin/config', {
    method: 'PATCH',
    body: JSON.stringify(partial),
  });

export const generateDiscount = () =>
  apiFetch<GenerateDiscountResponse>('/api/admin/discount/generate', {
    method: 'POST',
  });

export const fetchStats = () =>
  apiFetch<AdminStats>('/api/admin/stats');
