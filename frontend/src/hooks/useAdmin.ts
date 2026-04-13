/**
 * @author Krutik Raythatha
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchConfig,
  updateConfig as updateConfigApi,
  generateDiscount as generateDiscountApi,
  fetchStats,
} from '../api/admin';
import type { StoreConfig } from '../types';

export function useAdmin() {
  const queryClient = useQueryClient();

  const configQuery = useQuery({
    queryKey: ['admin', 'config'],
    queryFn: fetchConfig,
    staleTime: 10_000,
  });

  const statsQuery = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: fetchStats,
    staleTime: 5_000,
  });

  const updateConfigMutation = useMutation({
    mutationFn: (partial: Partial<StoreConfig>) => updateConfigApi(partial),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'config'] });
    },
  });

  const generateDiscountMutation = useMutation({
    mutationFn: generateDiscountApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });

  return {
    config: configQuery.data,
    isConfigLoading: configQuery.isLoading,
    configError: configQuery.error,

    stats: statsQuery.data,
    isStatsLoading: statsQuery.isLoading,
    statsError: statsQuery.error,

    updateConfig: (partial: Partial<StoreConfig>) =>
      updateConfigMutation.mutateAsync(partial),
    updateConfigPending: updateConfigMutation.isPending,
    updateConfigError: updateConfigMutation.error,
    updateConfigSuccess: updateConfigMutation.isSuccess,

    generateDiscount: () => generateDiscountMutation.mutateAsync(),
    generateDiscountPending: generateDiscountMutation.isPending,
    generateDiscountError: generateDiscountMutation.error,
    generatedCode: generateDiscountMutation.data,
    resetGenerateDiscount: () => generateDiscountMutation.reset(),
  };
}
