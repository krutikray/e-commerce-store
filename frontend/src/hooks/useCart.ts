/**
 * Manages cart state. Cart is created lazily on first addItem.
 * cartId is stored in CartContext (shared across all components).
 *
 * @author Krutik Raythatha
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createCart, fetchCart, addItem, removeItem } from '../api/cart';
import { checkout as checkoutApi } from '../api/orders';
import { useCartContext } from '../contexts/CartContext';
import type { EnrichedOrder } from '../types';

export function useCart() {
  const queryClient = useQueryClient();
  const { cartId, setCartId } = useCartContext();

  const cartQuery = useQuery({
    queryKey: ['cart', cartId],
    queryFn: () => fetchCart(cartId!),
    enabled: cartId !== null,
    staleTime: 0,
  });

  // ── Mutations ────────────────────────────────────────────────────────────────

  const addItemMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      let id = cartId;
      if (!id) {
        const { cartId: newId } = await createCart();
        setCartId(newId);
        id = newId;
      }
      return addItem(id, productId, quantity);
    },
    onSuccess: (_data, _vars, _ctx) => {
      const id = localStorage.getItem('cartId') ?? cartId;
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

  /** Decrease quantity by 1. If qty becomes 0, removes the item entirely. */
  const decreaseItemMutation = useMutation({
    mutationFn: async ({ productId }: { productId: string }) => {
      const item = cartQuery.data?.items.find((i) => i.productId === productId);
      if (!item) return;
      if (item.quantity <= 1) {
        return removeItem(cartId!, productId);
      }
      // No set-qty endpoint: remove then re-add with qty - 1
      await removeItem(cartId!, productId);
      return addItem(cartId!, productId, item.quantity - 1);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart', cartId] });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: ({ discountCode }: { discountCode?: string }) =>
      checkoutApi(cartId!, discountCode),
    onSuccess: (_order) => {
      const oldCartId = cartId;
      setCartId(null);
      if (oldCartId) queryClient.removeQueries({ queryKey: ['cart', oldCartId] });
      // Stock decremented on backend after checkout - refresh product list
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  // ── Derived state ────────────────────────────────────────────────────────────

  const itemCount =
    cartQuery.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  const getItemQuantity = (productId: string): number =>
    cartQuery.data?.items.find((i) => i.productId === productId)?.quantity ?? 0;

  // ── Public API ───────────────────────────────────────────────────────────────

  return {
    cartId,
    cart: cartQuery.data,
    isLoading: cartQuery.isLoading && cartId !== null,
    error: cartQuery.error,
    itemCount,
    getItemQuantity,

    addItem: (productId: string, quantity = 1) =>
      addItemMutation.mutateAsync({ productId, quantity }),
    removeItem: (productId: string) =>
      removeItemMutation.mutateAsync({ productId }),
    decreaseItem: (productId: string) =>
      decreaseItemMutation.mutateAsync({ productId }),

    checkout: (discountCode?: string): Promise<EnrichedOrder> => {
      const cart = cartQuery.data;
      return checkoutMutation.mutateAsync({ discountCode }).then((order) => ({
        ...order,
        items: order.items.map((item) => {
          const cartItem = cart?.items.find((ci) => ci.productId === item.productId);
          return {
            ...item,
            name: cartItem?.name ?? 'Unknown',
            lineTotal: item.unitPrice * item.quantity,
          };
        }),
      }));
    },

    addItemPending: addItemMutation.isPending,
    addItemProductId: addItemMutation.variables?.productId,
    decreaseItemPending: decreaseItemMutation.isPending,
    decreaseItemProductId: decreaseItemMutation.variables?.productId,
    removeItemPending: removeItemMutation.isPending,
    removeItemProductId: removeItemMutation.variables?.productId,
    checkoutPending: checkoutMutation.isPending,
    checkoutError: checkoutMutation.error,
  };
}
