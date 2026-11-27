"use client";

import { useSyncExternalStore } from "react";

/**
 * Варианты дизайна, которые заказчица выбирает на живом сайте:
 * курсор и шрифт заголовков. Храним в localStorage и в атрибутах <html>.
 */
import type { Prefs } from "./prefs-boot";
export type { CursorMode, FontMode, Prefs } from "./prefs-boot";

import { DEFAULT_PREFS, PREFS_KEY as KEY } from "./prefs-boot";
export { DEFAULT_PREFS };

let state: Prefs = DEFAULT_PREFS;
let loaded = false;
const ls = new Set<() => void>();

function apply() {
  const h = document.documentElement;
  h.dataset.cursor = state.cursor;
  h.dataset.font = state.font;
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {}
  apply();
}

export const prefs = {
  subscribe(l: () => void) {
    load();
    ls.add(l);
    return () => ls.delete(l);
  },
  get() {
    load();
    return state;
  },
  set(p: Partial<Prefs>) {
    state = { ...state, ...p };
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
    apply();
    ls.forEach((l) => l());
  },
};

export function usePrefs() {
  return useSyncExternalStore(prefs.subscribe, prefs.get, () => DEFAULT_PREFS);
}
