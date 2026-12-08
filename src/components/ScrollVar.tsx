"use client";

import { useEffect, useRef } from "react";
import { clamp, damp, onFrame, prefersReducedMotion } from "@/lib/motion";

/**
 * Ставит родителю CSS-переменные прокрутки:
 *  --p  от −1 (родитель внизу экрана) через 0 (в центре) до 1 (уходит вверх);
 *  --q  от 0 до 1: насколько родитель «въехал» — 1, когда его центр дошёл до центра экрана.
 * Значения сглажены; цикл работает, только пока родитель на экране.
 */
export default function ScrollVar() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    if (prefersReducedMotion()) {
      host.style.setProperty("--p", "0");
      host.style.setProperty("--q", "1");
      return;
    }
    let p = 0,
      target = 0,
      stop: (() => void) | null = null;
    const read = () => {
      const r = host.getBoundingClientRect();
      const vh = window.innerHeight;
      target = clamp((vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2), -1, 1);
    };
    const apply = () => {
      host.style.setProperty("--p", p.toFixed(4));
      host.style.setProperty("--q", clamp(p + 1, 0, 1).toFixed(4));
    };
    read();
    p = target;
    apply();
    const tick = (dt: number) => {
      read();
      const np = damp(p, target, 7, dt);
      if (Math.abs(np - p) < 0.0002) return;
      p = np;
      apply();
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) stop = onFrame(tick);
      else if (!e.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    io.observe(host);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, []);
  return <span ref={ref} hidden aria-hidden />;
}
