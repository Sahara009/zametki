"use client";

import { useEffect, useRef } from "react";
import type { CharmId } from "@/lib/data";
import { onFrame, prefersReducedMotion } from "@/lib/motion";
import { bodyAngle, DEFAULT_SIM, makeChain, stepChain, type Chain } from "@/lib/physics";
import { CharmArt, CHARM_MASS_OFFSET } from "./CharmArt";
import s from "./CharmRig.module.css";

interface Props {
  charms: CharmId[];
  /** элемент-колечко на блокноте, к которому всё подвешено */
  anchor: React.RefObject<HTMLElement | null>;
  letter?: string;
  /** масштаб шармов относительно базового (≈36 px) */
  scale?: number;
  /** лёгкий «ветерок» в покое */
  breeze?: boolean;
  /** разрешить хватать шармы мышью/пальцем */
  interactive?: boolean;
}

const LINKS = 2;
const STEP = 1 / 120;

/**
 * Физический подвес шармов. Слой лежит в «мировых» координатах (не внутри
 * трансформируемого блокнота), поэтому при движении блокнота шармы честно
 * отстают по инерции и раскачиваются.
 */
export default function CharmRig({ charms, anchor, letter = "z", scale = 1, breeze = true, interactive = true }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const chains = useRef(new Map<string, Chain>());
  const nodes = useRef(new Map<string, { g: SVGGElement | null; path: SVGPathElement | null }>());
  const wake = useRef<() => void>(() => {});
  const order = useRef<CharmId[]>([]);
  const mounted = useRef(false);

  // создание/удаление цепочек при изменении набора
  useEffect(() => {
    const a = anchorPoint();
    if (!a) return;
    charms.forEach((id, i) => {
      if (!chains.current.has(id)) {
        const side = i % 2 ? 1 : -1;
        const drop = mounted.current ? 170 * scale : 0; // добавленные позже — падают сверху
        chains.current.set(id, makeChain(a.x, a.y, LINKS + (i % 3) * 2, 9 * scale, CHARM_MASS_OFFSET * scale, drop, side));
      }
    });
    for (const id of [...chains.current.keys()]) if (!charms.includes(id as CharmId)) chains.current.delete(id);
    order.current = charms;
    mounted.current = true;
    wake.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charms.join(","), scale]);

  function anchorPoint() {
    const host = svg.current;
    const el = anchor.current;
    if (!host || !el) return null;
    const h = host.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // округляем до ¼ px: субпиксельное «дрожание» layout не должно будить физику
    const q = (v: number) => Math.round(v * 4) / 4;
    return { x: q(r.left + r.width / 2 - h.left), y: q(r.top + r.height / 2 - h.top) };
  }

  useEffect(() => {
    const reduce = prefersReducedMotion();
    let acc = 0;
    let quiet = 0;
    let stop: (() => void) | null = null;
    let visible = true;

    const render = () => {
      for (const id of order.current) {
        const c = chains.current.get(id);
        const node = nodes.current.get(id);
        if (!c || !node?.g) continue;
        const pts = c.pts;
        const body = pts[pts.length - 2];
        node.g.setAttribute("transform", `translate(${body.x.toFixed(2)} ${body.y.toFixed(2)}) rotate(${bodyAngle(c).toFixed(2)}) scale(${scale})`);
        let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
        for (let k = 1; k < pts.length - 1; k++) d += `L${pts[k].x.toFixed(1)} ${pts[k].y.toFixed(1)}`;
        node.path?.setAttribute("d", d);
        node.g.style.visibility = "visible";
      }
    };

    const frame = (dt: number, t: number) => {
      const a = anchorPoint();
      if (!a) return;
      acc += dt;
      let energy = 0;
      let idx = 0;
      while (acc >= STEP) {
        acc -= STEP;
        idx = 0;
        for (const id of order.current) {
          const c = chains.current.get(id);
          if (!c) continue;
          const spread = (idx - (order.current.length - 1) / 2) * 8 * scale;
          const wind = breeze && !reduce ? Math.sin(t / 1300 + idx * 1.7) * 60 : 0;
          energy += stepChain(c, a.x + spread, a.y, STEP, DEFAULT_SIM, wind);
          idx++;
        }
      }
      render();
      // засыпаем, если всё успокоилось и ветра нет
      // засыпаем, когда всё почти неподвижно (раньше порог был слишком строгим —
      // в каталоге несколько подвесов крутились вхолостую 60 раз в секунду)
      if (!breeze && energy < 0.003 && ![...chains.current.values()].some((c) => c.grabbed)) {
        if (++quiet > 60) halt();
      } else quiet = 0;
    };

    const start = () => {
      if (!stop && visible) {
        quiet = 0;
        stop = onFrame(frame);
      }
    };
    const halt = () => {
      stop?.();
      stop = null;
    };
    wake.current = start;

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else halt();
    });
    if (svg.current) io.observe(svg.current);

    // блокнот пошевелили — будим физику
    const onWake = () => start();
    window.addEventListener("zj:charms-wake", onWake);
    window.addEventListener("resize", onWake);

    if (reduce) {
      // без анимации: просто устанавливаем равновесие
      const a = anchorPoint();
      if (a)
        for (let k = 0; k < 400; k++)
          order.current.forEach((id, i) => {
            const c = chains.current.get(id);
            if (c) stepChain(c, a.x + (i - (order.current.length - 1) / 2) * 8 * scale, a.y, STEP, { ...DEFAULT_SIM, damping: 0.9 });
          });
      render();
    } else start();

    return () => {
      halt();
      io.disconnect();
      window.removeEventListener("zj:charms-wake", onWake);
      window.removeEventListener("resize", onWake);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale, breeze]);

  // перетаскивание шарма
  const onDown = (id: string) => (e: React.PointerEvent) => {
    if (!interactive) return;
    const c = chains.current.get(id);
    const host = svg.current;
    if (!c || !host) return;
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const h = host.getBoundingClientRect();
    c.grabbed = true;
    c.gx = e.clientX - h.left;
    c.gy = e.clientY - h.top;
    wake.current();
    const move = (ev: PointerEvent) => {
      const hh = host.getBoundingClientRect();
      c.gx = ev.clientX - hh.left;
      c.gy = ev.clientY - hh.top;
    };
    const up = () => {
      c.grabbed = false;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <svg ref={svg} className={s.rig} aria-hidden>
      {charms.map((id) => (
        <g key={id}>
          <path
            ref={(el) => {
              const n = nodes.current.get(id) ?? { g: null, path: null };
              n.path = el;
              nodes.current.set(id, n);
            }}
            className={s.chain}
            strokeWidth={1.6 * scale}
          />
          <g
            ref={(el) => {
              const n = nodes.current.get(id) ?? { g: null, path: null };
              n.g = el;
              nodes.current.set(id, n);
            }}
            data-charm=""
            className={interactive ? s.charm : undefined}
            onPointerDown={onDown(id)}
          >
            <CharmArt id={id} letter={letter} />
          </g>
        </g>
      ))}
    </svg>
  );
}
