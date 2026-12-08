"use client";

import { useEffect, useRef } from "react";
import { BUNNIES } from "./bunnies";
import s from "./BunnyDivider.module.css";

/**
 * Разделитель секций: шесть зайцев. По очереди, справа налево, каждый подпрыгивает,
 * потом ряд замирает на ~3 секунды — и снова. Анимация чисто на CSS и стоит на паузе,
 * пока разделитель не на экране; при «уменьшить движение» зайцы просто стоят.
 */
export default function BunnyDivider() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(([e]) => {
      el.dataset.on = e.isIntersecting ? "1" : "0";
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const n = BUNNIES.length;
  return (
    <div ref={root} className={s.divider} data-on="0" aria-hidden>
      <div className={s.row}>
        {BUNNIES.map((b, i) => (
          <span
            key={i}
            className={s.bunny}
            style={{
              ["--w" as string]: b.w,
              ["--h" as string]: b.h,
              ["--lift" as string]: b.lift,
              // справа налево: последний прыгает первым
              ["--order" as string]: n - 1 - i,
            }}
          >
            <svg viewBox={`0 0 ${b.w} ${b.h}`} className={s.svg}>
              <path d={b.d} fillRule="evenodd" />
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}
