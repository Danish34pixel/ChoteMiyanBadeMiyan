import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'cmbm.cart.v1';
const MAX_QTY = 99;

export const lineKey = (item) => `${item.productId}:${item.variantId || ''}`;

function readStorage() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) => i && typeof i.productId === 'string' && Number.isInteger(i.quantity) && i.quantity > 0,
    );
  } catch {
    return [];
  }
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStorage);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage may be unavailable (private mode); cart still works in memory */
    }
  }, [items]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) setItems(readStorage());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addItem = useCallback((item, quantity = 1) => {
    setItems((current) => {
      const key = lineKey(item);
      const existing = current.find((i) => lineKey(i) === key);
      if (existing) {
        return current.map((i) =>
          lineKey(i) === key
            ? { ...i, ...item, quantity: Math.min(MAX_QTY, i.quantity + quantity) }
            : i,
        );
      }
      return [...current, { ...item, quantity: Math.min(MAX_QTY, quantity) }];
    });
  }, []);

  const setQuantity = useCallback((key, quantity) => {
    setItems((current) =>
      current.map((i) =>
        lineKey(i) === key ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY, quantity)) } : i,
      ),
    );
  }, []);

  const removeItem = useCallback((key) => {
    setItems((current) => current.filter((i) => lineKey(i) !== key));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      addItem,
      setQuantity,
      removeItem,
      clear,
    }),
    [items, addItem, setQuantity, removeItem, clear],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
