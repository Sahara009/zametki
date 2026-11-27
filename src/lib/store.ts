"use client";

import { useSyncExternalStore } from "react";
import type { NotebookConfig } from "./data";

/**
 * Крошечный стор корзины без зависимостей.
 * Хранится в localStorage, синхронизируется между вкладками.
 */

export interface CartItem {
  key: string;
  kind: "product" | "custom";
  slug?: string;
  title: string;
  price: number;
  qty: number;
  config: NotebookConfig;
}

type Listener = () => void;
const KEY = "zj-cart-v1";
const EMPTY: CartItem[] = [];

let items: CartItem[] = EMPTY;
let loaded = false;
const listeners = new Set<Listener>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) items = JSON.parse(raw);
  } catch {
    items = EMPTY;
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    try {
      items = e.newValue ? JSON.parse(e.newValue) : EMPTY;
    } catch {
      items = EMPTY;
    }
    emit();
  });
}

function emit() {
  listeners.forEach((l) => l());
}

function commit(next: CartItem[]) {
  items = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* приватный режим — корзина живёт до перезагрузки */
  }
  emit();
  // событие для «подпрыгивания» иконки корзины
  window.dispatchEvent(new CustomEvent("zj:cart-add"));
}

export const cart = {
  subscribe(l: Listener) {
    load();
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get() {
    load();
    return items;
  },
  add(item: Omit<CartItem, "qty" | "key"> & { key?: string }) {
    const key = item.key ?? (item.kind === "product" ? `p:${item.slug}` : `c:${Date.now().toString(36)}`);
    const found = items.find((i) => i.key === key);
    if (found) commit(items.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i)));
    else commit([...items, { ...item, key, qty: 1 }]);
  },
  setQty(key: string, qty: number) {
    if (qty <= 0) return cart.remove(key);
    items = items.map((i) => (i.key === key ? { ...i, qty: Math.min(qty, 9) } : i));
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
    emit();
  },
  remove(key: string) {
    items = items.filter((i) => i.key !== key);
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
    emit();
  },
  clear() {
    items = EMPTY;
    try {
      localStorage.removeItem(KEY);
    } catch {}
    emit();
  },
};

export function useCart() {
  return useSyncExternalStore(cart.subscribe, cart.get, () => EMPTY);
}

export const cartCount = (list: CartItem[]) => list.reduce((s, i) => s + i.qty, 0);
export const cartTotal = (list: CartItem[]) => list.reduce((s, i) => s + i.qty * i.price, 0);
