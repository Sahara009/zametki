"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, damp, onFrame, prefersReducedMotion } from "@/lib/motion";
import s from "./PackagingScroll.module.css";

/**
 * Упаковка v3: две светлые коробки по центру, одна над другой как два слоя.
 * При прокрутке верхняя (оливковая) стирается горизонтальной кромкой снизу вверх,
 * и под ней проступает нижняя (розовая). Нижняя видна только под кромкой — заранее не просвечивает.
 *
 * Скролл → q (0…1) → e (0…1) со «стоянками» в начале и в конце; e сглаживается (damp).
 * Меняется одна CSS-переменная --e на сцене: маски обоих слоёв.
 */

const BOXES = [
  {
    src: "/images/box-olive.webp",
    alt: "Оливковая коробка zametki.journal, открытая, с открыткой внутри",
    name: "оливковая",
    note: "светлая, на каждый день",
  },
  {
    src: "/images/box-pink.webp",
    alt: "Розовая коробка zametki.journal, открытая, с открыткой внутри",
    name: "розовая",
    note: "нежная — для подарка",
  },
];

const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export default function PackagingScroll() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setStill(true);
      return;
    }
    const sec = root.current!;
    let e = 0,
      target = 0,
      shown = 0;
    let stop: (() => void) | null = null;

    const read = () => {
      const r = sec.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      target = smooth(0.2, 0.8, clamp(-r.top / Math.max(1, run), 0, 1));
    };
    const draw = () => {
      stage.current?.style.setProperty("--e", e.toFixed(4));
      const a = e > 0.5 ? 1 : 0;
      if (a !== shown) {
        shown = a;
        setActive(a);
      }
    };
    read();
    e = target;
    draw();
    const tick = (dt: number) => {
      read();
      e = damp(e, target, 8, dt);
      if (Math.abs(e - target) < 0.0005) e = target;
      draw();
    };
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !stop) stop = onFrame(tick);
      else if (!en.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    io.observe(sec);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, []);

  return (
    <section ref={root} className={s.pack} data-still={still ? "1" : "0"} aria-label="Упаковка">
      <div className={s.pin}>
        <div className={`container ${s.col}`}>
          <header className={s.head}>
            <p className="eyebrow">упаковка</p>
            <h2 className="h2">Открывать — тоже часть истории</h2>
            <p className={s.lead}>Каждый блокнот приезжает в коробке с нашей иллюстрацией, открыткой и наклейками — в оливковом или розовом цвете.</p>
          </header>

          <div ref={stage} className={s.stage} data-no-reveal>
            {/* нижний слой — розовая, верхний — оливковая, которую «стирают» снизу вверх */}
            <div className={`${s.layer} ${s.under}`}>
              <img src={BOXES[1].src} alt={BOXES[1].alt} loading="lazy" decoding="async" draggable={false} />
            </div>
            <div className={`${s.layer} ${s.over}`}>
              <img src={BOXES[0].src} alt={BOXES[0].alt} loading="lazy" decoding="async" draggable={false} />
            </div>
          </div>

          <div className={s.caption} aria-live="polite">
            {BOXES.map((b, i) => (
              <p key={b.name} className={s.cap} data-on={(still ? i === 0 : active === i) ? "1" : "0"}>
                <span className={s.capName}>{b.name}</span>
                <span className={`hand ${s.capNote}`}>{b.note}</span>
              </p>
            ))}
          </div>
          <span className={`hand ${s.hint}`} aria-hidden>
            листайте ↓
          </span>
        </div>
      </div>
    </section>
  );
}
