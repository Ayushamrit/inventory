'use client';
import { createContext, useContext, useState, useCallback } from 'react';
import { pricePerUnit, toBaseQty, UNITS } from '@/lib/units';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]); // [{product, qty, unit}]

  const addItem = useCallback((product) => {
    setItems(prev => {
      const existing = prev.find(i => i.product._id === product._id);
      if (existing) return prev;
      const defaultUnit = Object.keys(UNITS).find(k => UNITS[k].dimension === product.dimension);
      return [...prev, { product, qty: 1, unit: defaultUnit }];
    });
  }, []);

  const removeItem = useCallback((productId) => {
    setItems(prev => prev.filter(i => i.product._id !== productId));
  }, []);

  const updateItem = useCallback((productId, updates) => {
    setItems(prev => prev.map(i => i.product._id === productId ? { ...i, ...updates } : i));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const cartTotal = items.reduce((sum, item) => {
    const baseQ = toBaseQty(item.qty, item.unit);
    const price = baseQ * parseFloat(item.product.basePrice);
    return sum + (isNaN(price) ? 0 : price);
  }, 0);

  const cartCount = items.length;

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateItem, clearCart, cartTotal, cartCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
