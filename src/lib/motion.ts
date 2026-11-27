"use client";

/**
 * Общий rAF-цикл: все анимации сайта крутятся в одном кадре,
 * и цикл сам останавливается, когда подписчиков нет.
 */
type Tick = (dt: number, t: number) => void;
const ticks = new Set<Tick>();
let raf = 0;
let last = 0;

function loop(t: number) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  ticks.forEach((f) => f(dt, t));
  raf = ticks.size ? requestAnimationFrame(loop) : 0;
}

export function onFrame(fn: Tick): () => void {
  ticks.add(fn);
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  return () => {
    ticks.delete(fn);
  };
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Экспоненциальное сглаживание, не зависящее от частоты кадров. */
export const damp = (a: number, b: number, lambda: number, dt: number) =>
  a + (b - a) * (1 - Math.exp(-lambda * dt));

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
