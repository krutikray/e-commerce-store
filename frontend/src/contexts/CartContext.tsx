/**
 * Shared cart ID context — ensures all components (Nav, pages) react to
 * the same cartId state instead of maintaining separate localStorage reads.
 *
 * @author Krutik Raythatha
 */
import { createContext, useContext, useState, type ReactNode } from 'react';

export const CART_ID_KEY = 'cartId';

interface CartContextValue {
  cartId: string | null;
  setCartId: (id: string | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartId, setCartIdState] = useState<string | null>(
    () => localStorage.getItem(CART_ID_KEY),
  );

  const setCartId = (id: string | null) => {
    if (id) {
      localStorage.setItem(CART_ID_KEY, id);
    } else {
      localStorage.removeItem(CART_ID_KEY);
    }
    setCartIdState(id);
  };

  return (
    <CartContext.Provider value={{ cartId, setCartId }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCartContext() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCartContext must be used inside <CartProvider>');
  return ctx;
}
