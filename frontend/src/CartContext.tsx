import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { CartLine } from './types';

const CART_KEY = 'cart';
export const MAX_QUANTITY = 10; // most copies of one offer in a cart

// Reads the saved cart. Anything broken or unexpected becomes an empty cart.
function loadCart(): CartLine[] {
  try {
    const data = JSON.parse(localStorage.getItem(CART_KEY) ?? '[]');
    if (!Array.isArray(data)) return [];
    // Keep only well-formed lines, in case someone edited localStorage by hand.
    return data.filter(
      (line) => Number.isInteger(line?.offer_id) && Number.isInteger(line?.quantity) && line.quantity > 0
    );
  } catch {
    return [];
  }
}

interface CartContextValue {
  lines: CartLine[];
  count: number; // total items, for the header
  add: (offerId: number) => void;
  setQuantity: (offerId: number, quantity: number) => void;
  remove: (offerId: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  // Passing the function itself (not its result) makes React read localStorage only once.
  const [lines, setLines] = useState<CartLine[]>(loadCart);

  // Save the cart every time it changes.
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(lines));
    } catch {
      // storage full or blocked: the cart still works until the tab closes
    }
  }, [lines]);

  // Adds one copy of an offer. (current => ...) always starts from the latest cart.
  function add(offerId: number) {
    setLines((current) => {
      const existing = current.find((line) => line.offer_id === offerId);
      if (existing) {
        return current.map((line) =>
          line.offer_id === offerId
            ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + 1) }
            : line
        );
      }
      return [...current, { offer_id: offerId, quantity: 1 }];
    });
  }

  // Sets an exact quantity; a quantity below 1 removes the line.
  function setQuantity(offerId: number, quantity: number) {
    setLines((current) =>
      quantity < 1
        ? current.filter((line) => line.offer_id !== offerId)
        : current.map((line) =>
            line.offer_id === offerId
              ? { ...line, quantity: Math.min(MAX_QUANTITY, quantity) }
              : line
          )
    );
  }

  function remove(offerId: number) {
    setLines((current) => current.filter((line) => line.offer_id !== offerId));
  }

  function clear() {
    setLines([]);
  }

  const count = lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <CartContext.Provider value={{ lines, count, add, setQuantity, remove, clear }}>
      {children}
    </CartContext.Provider>
  );
}

// Hook that components call: const { lines, add } = useCart();
export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside <CartProvider>');
  return value;
}