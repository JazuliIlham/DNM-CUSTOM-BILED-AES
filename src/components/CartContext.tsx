'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export interface CartItem {
  product_id: string;
  slug: string;
  product_name: string;
  variant_id: string;
  variant_name: string;
  unit_label: string;
  sku: string;
  price: number;
  install_fee: number;
  supports_install: boolean;
  is_install_package: boolean;
  weight_gram: number;
  max_stock: number;
  quantity: number;
  image_url: string;
}

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  addItem: (item: CartItem) => void;
  updateQuantity: (variantId: string, isInstall: boolean, qty: number) => void;
  removeItem: (variantId: string, isInstall: boolean) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | null>(null);
const STORAGE_KEY = 'dnmcustom_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setItems(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  }, [items, loaded]);

  const addItem = (newItem: CartItem) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.variant_id === newItem.variant_id &&
          i.is_install_package === newItem.is_install_package
      );
      if (idx >= 0) {
        const updated = [...prev];
        const nextQty = Math.min(
          newItem.max_stock,
          updated[idx].quantity + newItem.quantity
        );
        updated[idx] = { ...updated[idx], quantity: nextQty, max_stock: newItem.max_stock };
        return updated;
      }
      return [...prev, newItem];
    });
  };

  const updateQuantity = (variantId: string, isInstall: boolean, qty: number) => {
    if (qty <= 0) {
      removeItem(variantId, isInstall);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variant_id === variantId && i.is_install_package === isInstall
          ? { ...i, quantity: Math.min(i.max_stock, qty) }
          : i
      )
    );
  };

  const removeItem = (variantId: string, isInstall: boolean) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.variant_id === variantId && i.is_install_package === isInstall)
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, totalItems, addItem, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
