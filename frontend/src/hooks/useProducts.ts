/**
 * @author Krutik Raythatha
 */
import { useQuery } from '@tanstack/react-query';
import { fetchProducts } from '../api/products';

export function useProducts() {
  const query = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
    staleTime: 60_000,
  });

  return {
    products: query.data?.products ?? [],
    isLoading: query.isLoading,
    error: query.error,
  };
}
