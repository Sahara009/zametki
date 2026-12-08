"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, damp, onFrame, prefersReducedMotion } from "@/lib/motion";
import s from "./ProcessRibbon.module.css";

/**
 * «Как рождается блокнот»: при прокрутке тянется кожаная ленточка со строчкой —
 * удлиняется, петляет то вправо, то влево, закручивается, а вокруг неё по очереди
 * появляются шаги. На кончике ленты — латунный наконечник.
 *
 * Режиссура (vizavi-motion): 1) прямая линия-таймлайн; 2) **лента-кривая с петлями, рисуется скроллом**;
 * 3) нитка, прошивающая карточки. Выбран 2 — живее и «в материале» (кожа + строчка).
 * Техника: путь строится под реальный размер блока (без растяжения толщины), рисуется через
 * маску со stroke-dashoffset; шаг открывается, когда кончик ленты доходит до его высоты.
 */

export interface Step {
  n: string;
  t: string;
  d: string;
}

/** точки ленты в долях блока (x, y); каждая тройка после первой — кубическая кривая */
const DESKTOP: number[][] = [
  [0.5, 0],
  [0.5, 0.08], [0.86, 0.075], [0.82, 0.19],
  [0.79, 0.27], [0.64, 0.265], [0.66, 0.215],
  [0.68, 0.165], [0.82, 0.21], [0.7, 0.295],
  [0.59, 0.38], [0.16, 0.35], [0.2, 0.475],
  [0.23, 0.565], [0.38, 0.55], [0.36, 0.5],
  [0.34, 0.45], [0.22, 0.515], [0.3, 0.6],
  [0.4, 0.69], [0.84, 0.66], [0.8, 0.775],
  [0.77, 0.86], [0.3, 0.82], [0.28, 0.9],
  [0.26, 0.97], [0.5, 0.95], [0.5, 1],
];
const MOBILE: number[][] = [
  [0.12, 0],
  [0.12, 0.08], [0.24, 0.1], [0.2, 0.2],
  [0.17, 0.27], [0.06, 0.25], [0.09, 0.21],
  [0.12, 0.17], [0.22, 0.24], [0.12, 0.33],
  [0.03, 0.42], [0.24, 0.43], [0.17, 0.53],
  [0.11, 0.6], [0.04, 0.57], [0.08, 0.54],
  [0.13, 0.5], [0.2, 0.6], [0.12, 0.68],
  [0.04, 0.76], [0.23, 0.78], [0.16, 0.87],
  [0.12, 0.92], [0.12, 0.96], [0.12, 1],
];

function build(pts: number[][], w: number, h: number) {
  const P = (p: number[]) => `${(p[0] * w).toFixed(1)} ${(p[1] * h).toFixed(1)}`;
  let d = `M${P(pts[0])}`;
  for (let i = 1; i + 2 <= pts.length - 1; i += 3) d += ` C${P(pts[i])} ${P(pts[i + 1])} ${P(pts[i + 2])}`;
  return d;
}

export default function ProcessRibbon({ title, steps }: { title: string; steps: Step[] }) {
  const root = useRef<HTMLDivElement>(null);
  const reveal = useRef<SVGPathElement>(null);
  const tip = useRef<SVGGElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; d: string; mobile: boolean } | null>(null);
  const [shown, setShown] = useState(0);

  // путь под реальный размер блока
  useEffect(() => {
    const el = root.current!;
    const make = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      const mobile = w < 760;
      setGeo({ w, h, mobile, d: build(mobile ? MOBILE : DESKTOP, w, h) });
    };
    make();
    const ro = new ResizeObserver(make);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // прокрутка → длина ленты
  useEffect(() => {
    if (!geo) return;
    const el = root.current!;
    const path = reveal.current!;
    const total = path.getTotalLength();
    path.style.strokeDasharray = `${total} ${total}`;
    // y каждого шага — в долях высоты блока
    const anchors = steps.map((_, i) => ((i + 0.5) / steps.length) * geo.h);
    const still = prefersReducedMotion();
    let p = still ? 1 : 0,
      target = p,
      count = -1;
    let stop: (() => void) | null = null;

    const draw = () => {
      const L = total * p;
      path.style.strokeDashoffset = String(total - L);
      const pt = path.getPointAtLength(Math.max(0.01, L));
      tip.current?.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      if (tip.current) tip.current.style.opacity = p > 0.003 && p < 0.997 ? "1" : "0";
      let c = 0;
      for (const a of anchors) if (pt.y >= a - 60 || p > 0.995) c++;
      if (c !== count) {
        count = c;
        setShown(c);
      }
    };
    const read = () => {
      const r = el.getBoundingClientRect();
      // кончик ленты держится примерно на 60% высоты экрана
      target = clamp((window.innerHeight * 0.62 - r.top) / r.height, 0, 1);
    };
    if (still) {
      draw();
      return;
    }
    read();
    p = target;
    draw();
    const tick = (dt: number) => {
      read();
      const np = damp(p, target, 6, dt);
      if (Math.abs(np - p) < 0.00005 && Math.abs(target - np) < 0.0005) return;
      p = np;
      draw();
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) stop = onFrame(tick);
      else if (!e.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [geo, steps]);

  return (
    <section className={`section paper-grain ${s.process}`} style={{ ["--grain-blend" as string]: "multiply", ["--grain-img" as string]: "url(/textures/paper-light.png)" }}>
      <div className="container">
        <h2 className={`h2 ${s.title}`}>{title}</h2>
        <div ref={root} className={s.field} data-no-reveal style={{ ["--n" as string]: steps.length }}>
          {geo && (
            <svg className={s.svg} viewBox={`0 0 ${geo.w} ${geo.h}`} width={geo.w} height={geo.h} aria-hidden>
              <defs>
                <mask id="zj-ribbon-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={geo.w} height={geo.h}>
                  <path ref={reveal} d={geo.d} fill="none" stroke="#fff" strokeWidth={44} strokeLinecap="round" />
                </mask>
              </defs>
              <g mask="url(#zj-ribbon-mask)">
                {/* тень, кожа, светлая кромка, строчка */}
                <path d={geo.d} className={s.shadow} />
                <path d={geo.d} className={s.leather} />
                <path d={geo.d} className={s.sheen} />
                <path d={geo.d} className={s.stitch} />
              </g>
              <g ref={tip} className={s.tip}>
                <circle r="9" />
                <circle r="3.2" className={s.tipHole} />
              </g>
            </svg>
          )}
          <ol className={s.steps}>
            {steps.map((x, i) => (
              <li
                key={x.n}
                className={s.step}
                data-side={geo?.mobile ? "m" : i % 2 === 0 ? "l" : "r"}
                data-on={i < shown ? "1" : "0"}
                style={{ ["--i" as string]: i }}
              >
                <span className={`hand ${s.n}`}>{x.n}</span>
                <h3 className="h3">{x.t}</h3>
                <p>{x.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
