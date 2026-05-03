"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { type Photo } from "./firebase";

interface CartItem {
  photo: Photo;
  addedAt: number;
}

interface CartStore {
  items: CartItem[];
  addItem: (photo: Photo) => void;
  removeItem: (photoId: string) => void;
  clearCart: () => void;
  isInCart: (photoId: string) => boolean;
  getTotal: (pricePerPhoto: number) => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (photo: Photo) => {
        const { items } = get();
        if (!items.find((item) => item.photo.id === photo.id)) {
          set({ items: [...items, { photo, addedAt: Date.now() }] });
        }
      },

      removeItem: (photoId: string) => {
        const { items } = get();
        set({ items: items.filter((item) => item.photo.id !== photoId) });
      },

      clearCart: () => {
        set({ items: [] });
      },

      isInCart: (photoId: string) => {
        const { items } = get();
        return items.some((item) => item.photo.id === photoId);
      },

      getTotal: (pricePerPhoto: number) => {
        const { items } = get();
        return items.length * pricePerPhoto;
      },
    }),
    {
      name: "streetframe-cart",
    }
  )
);
