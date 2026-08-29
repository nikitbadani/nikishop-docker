import { createContext, useCallback, useContext, useState } from 'react';

const UIContext = createContext(null);

// Holds UI-only state that multiple components need to share but that has
// nothing to do with cart/auth data itself - right now just whether the
// cart drawer is open.
export function UIProvider({ children }) {
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const openCartDrawer = useCallback(() => setCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setCartDrawerOpen(false), []);
  const toggleCartDrawer = useCallback(() => setCartDrawerOpen((o) => !o), []);

  const value = { cartDrawerOpen, openCartDrawer, closeCartDrawer, toggleCartDrawer };
  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider');
  return ctx;
}
