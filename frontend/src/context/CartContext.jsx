import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { api } from '../api/client';

const CartContext = createContext(null);

/*
 * WHY THIS FILE EXISTS (read this before touching cart logic)
 * ------------------------------------------------------------
 * The old app kept its own idea of "how many apples are in the cart" in
 * several different places at once - one count inside the store card,
 * another inside the cart page, sometimes built by pushing a new row into
 * a local array instead of updating the existing one. Those copies drifted
 * apart, which is exactly how you end up with three separate "apples" rows
 * that silently add up to a bogus total.
 *
 * The fix is architectural, not a patch: there is exactly ONE place that
 * holds cart data (this context), and every screen reads from it instead of
 * keeping its own counter. Every mutation sends the change to Flask and
 * then REPLACES the local cart with whatever the server sends back -
 * it never merges, appends, or guesses. The backend's `cart` table has a
 * unique key per (customer, item), so the server's response is always the
 * single correct row per item. As long as the client trusts that response
 * completely, duplicate rows and phantom quantities can't happen.
 */

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]); // authoritative - always mirrors the last server response
  const [pending, setPending] = useState({}); // { [itemName]: true } while a request for that item is in flight

  const cartMap = useMemo(() => {
    const map = {};
    for (const item of cart) map[item.name] = item;
    return map;
  }, [cart]);

  const itemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const subtotal = useMemo(
    () => Math.round(cart.reduce((sum, item) => sum + item.subtotal, 0) * 100) / 100,
    [cart]
  );

  const getQuantity = useCallback((name) => cartMap[name]?.quantity || 0, [cartMap]);
  const isPending = useCallback((name) => !!pending[name], [pending]);

  const setCartFromServer = useCallback((serverCart) => {
    setCart(Array.isArray(serverCart) ? serverCart : []);
  }, []);

  const refreshCart = useCallback(async () => {
    const data = await api.get('/api/cart');
    setCartFromServer(data.cart);
    return data;
  }, [setCartFromServer]);

  // Guards against double-clicks firing two overlapping requests for the
  // same item, which was the other half of the "runaway quantity" bug.
  const withPending = useCallback(async (name, fn) => {
    setPending((p) => ({ ...p, [name]: true }));
    try {
      return await fn();
    } finally {
      setPending((p) => ({ ...p, [name]: false }));
    }
  }, []);

  const addToCart = useCallback(
    (name, quantity = 1) =>
      withPending(name, async () => {
        const data = await api.post('/api/cart/add', { item_name: name, quantity });
        setCartFromServer(data.cart);
        return data;
      }),
    [withPending, setCartFromServer]
  );

  const changeQuantity = useCallback(
    (name, action, quantity = 1) =>
      withPending(name, async () => {
        const data = await api.post('/api/cart/update', { item: name, action, quantity });
        setCartFromServer(data.cart);
        return data;
      }),
    [withPending, setCartFromServer]
  );

  const increment = useCallback((name) => changeQuantity(name, 'increase', 1), [changeQuantity]);
  const decrement = useCallback((name) => changeQuantity(name, 'decrease', 1), [changeQuantity]);

  // Removes the whole line in one call instead of clicking "-" N times.
  const removeItem = useCallback(
    (name) => {
      const qty = getQuantity(name);
      if (qty <= 0) return Promise.resolve();
      return changeQuantity(name, 'decrease', qty);
    },
    [changeQuantity, getQuantity]
  );

  const value = {
    cart,
    itemCount,
    subtotal,
    getQuantity,
    isPending,
    addToCart,
    increment,
    decrement,
    removeItem,
    refreshCart,
    setCartFromServer,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
