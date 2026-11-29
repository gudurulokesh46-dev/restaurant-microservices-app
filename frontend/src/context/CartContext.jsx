import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';

export const CartContext = createContext(null);

const CART_KEY = 'cart';

const getId = (item) => item?.menuItemId ?? item?.id;

// Read the saved cart, dropping anything malformed
function loadCart() {
  try {
    const stored = localStorage.getItem(CART_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((i) => i && getId(i) != null && Number(i.quantity) > 0)
      .map((i) => ({
        ...i,
        price: Number(i.price) || 0,
        quantity: Math.floor(Number(i.quantity)),
      }));
  } catch (err) {
    console.error('Failed to parse cart items from localStorage:', err);
    return [];
  }
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(loadCart);

  // Save the cart whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cartItems));
    } catch (err) {
      console.error('Failed to save cart items to localStorage:', err);
    }
  }, [cartItems]);

  const addToCart = useCallback((menuItem) => {
    const itemId = getId(menuItem);
    if (itemId == null) return;

    setCartItems((prev) => {
      const existing = prev.find((i) => getId(i) === itemId);
      if (existing) {
        return prev.map((i) =>
          getId(i) === itemId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: itemId,
          menuItemId: itemId,
          name: menuItem.name,
          price: Number(menuItem.price) || 0,
          quantity: 1,
        },
      ];
    });
  }, []);

  // delta: +1 to increase, -1 to decrease (item is removed at 0)
  const updateQuantity = useCallback((itemId, delta) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          getId(item) === itemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((itemId) => {
    setCartItems((prev) => prev.filter((i) => getId(i) !== itemId));
  }, []);

  const clearCart = useCallback(() => setCartItems([]), []);

  const total = useMemo(() => {
    const sum = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    return Math.round(sum * 100) / 100;
  }, [cartItems]);

  const cartCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.quantity, 0),
    [cartItems]
  );

  const value = useMemo(
    () => ({
      cartItems,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      total,
      cartCount,
    }),
    [cartItems, addToCart, updateQuantity, removeFromCart, clearCart, total, cartCount]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}