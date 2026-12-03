"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CompareItem = {
  id: string;
  title: string;
  location: string;
  price: number;
  beds: number | null;
  baths: number | null;
  areaSqFt: number | null;
  type: string;
  purpose: string;
  imageUrl: string | null;
};

type CompareState = {
  items: CompareItem[];
  toggle: (item: CompareItem) => { ok: boolean; message?: string };
  remove: (id: string) => void;
  clear: () => void;
};

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (item) => {
        const existing = get().items.find((entry) => entry.id === item.id);
        if (existing) {
          set({ items: get().items.filter((entry) => entry.id !== item.id) });
          return { ok: true };
        }
        if (get().items.length >= 4) {
          return {
            ok: false,
            message: "You can compare up to 4 residences at a time.",
          };
        }
        set({ items: [...get().items, item] });
        return { ok: true };
      },
      remove: (id) =>
        set({ items: get().items.filter((entry) => entry.id !== id) }),
      clear: () => set({ items: [] }),
    }),
    { name: "estatex-compare" },
  ),
);
