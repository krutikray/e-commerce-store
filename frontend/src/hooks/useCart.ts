/**
 * Manages cart state with localStorage persistence.
 * Cart is not created eagerly — only on first addItem call.
 *
 * @author Krutik Raythatha
 */
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createCart, fetchCart, addItem, removeItem } from '../api/cart';
import { checkout as checkoutApi } from '../api/orders';

const CART_ID_KEY = 'cartId';

export function useCart() {
  const queryClient = useQueryClient();
  const [cartId, setCartId] = useState<string | null>(
    () => localStorage.getItem(CART_ID_KEY),
  );

  const cartQuery = useQuery({
    queryKey: ['cart', cartId],
    queryFn: () => fetchCart(cartId!),
    enabled: cartId !== null,
    staleTime: 0,
  });

  const addItemMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      let id = cartId;
      if (!id) {
        const { cartId: newId } = await createCart();
        localStorage.setItem(CART_ID_KEY, newId);
        setCartId(newId);
        id = newId;
      }
      return addItem(id, productId, quantity);
    },
    onSuccess: (_data, _vars, _ctx) => {
      const id = localStorage.getItem(CART_ID_KEY);
      if (id) queryClient.invalidateQueries({ queryKey: ['cart', id] });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: ({ productId }: { productId: string }) =>
      removeItem(cartId!, productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart', cartId] });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: ({ discountCode }: { discountCode?: string }) =>
      checkoutApi(cartId!, discountCode),
    onSuccess: () => {
      localStorage.removeItem(CART_ID_KEY);
      queryClient.removeQueries({ queryKey: ['cart', cartId] });
      setCartId(null);
    },
  });

  const itemCount =
    cartQuery.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return {
    cartId,
    cart: cartQuery.data,
    isLoading: cartQuery.isLoading && cartId !== null,
    error: cartQuery.error,
    itemCount,
    addItem: (productId: string, quantity = 1) =>
      addItemMutation.mutateAsync({ productId, quantity }),
    removeItem: (productId: string) =>
      removeItemMutation.mutateAsync({ productId }),
    checkout: (discountCode?: string) =>
      checkoutMutation.mutateAsync({ discountCode }),
    addItemPending: addItemMutation.isPending,
    addItemProductId: addItemMutation.variables?.productId,
    removeItemPending: removeItemMutation.isPending,
    removeItemProductId: removeItemMutation.variables?.productId,
    checkoutPending: checkoutMutation.isPending,
    checkoutError: checkoutMutation.error,
  };
}
