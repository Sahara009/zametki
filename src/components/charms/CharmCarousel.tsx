"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CHARM_COLLECTION } from "@/lib/data";
import { rub } from "@/lib/pricing";
import { clamp, onFrame, prefersReducedMotion } from "@/lib/motion";
import { bodyAngle, makeChain, stepChain, type Chain, type SimOpts } from "@/lib/physics";
import { CharmArt, CHARM_MASS_OFFSET } from "./CharmArt";
import s from "./CharmCarousel.module.css";

/**
 * Карусель шармов: все шармы коллекции висят на одной ленте.
 * Ленту тянешь (мышь, палец, колёсико/тачпад) — она едет с инерцией,
 * а шармы отстают и раскачиваются по физике, в сторону, обратную движению.
 */

const GAP = 150; // расстояние между подвесами, px
const SC = 1.9; // масштаб шармов
const STEP = 1 / 120;
// мягкий режим: тяжелее и медленнее маятник, сильнее затухание
const SIM: SimOpts = { gravity: 1700, damping: 0.975, iterations: 10 };
const VMAX = 800; // предел скорости ленты, px/s
// предел раскачки: ни одно звено не уходит от вертикали дальше 48° — шармы не «крутят солнышко»
const MAX_SWING = (48 * Math.PI) / 180;

/** Ограничивает угол каждого звена конусом вокруг вертикали и гасит лишнюю скорость. */
function limitSwing(c: Chain) {
  const pts = c.pts;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1];
    const p = pts[k];
    const dx = p.x - a.x;
    const dy = p.y - a.y;
    const ang = Math.atan2(dx, dy); // 0 = строго вниз
    if (Math.abs(ang) <= MAX_SWING) continue;
    const L = Math.hypot(dx, dy);
    const lim = Math.sign(ang) * MAX_SWING;
    const nx = a.x + Math.sin(lim) * L;
    const ny = a.y + Math.cos(lim) * L;
    // скорость (в verlet это p − prev) после упора сильно гасим
    const vx = (p.x - p.px) * 0.35;
    const vy = (p.y - p.py) * 0.35;
    p.x = nx;
    p.y = ny;
    p.px = nx - vx;
    p.py = ny - vy;
  }
}
// пружина «ленты»: подвесы догоняют трек плавно, без рывков (критическое затухание)
const RAIL_K = 55;
const RAIL_C = 2 * Math.sqrt(RAIL_K);

export default function CharmCarousel() {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const chains = useRef<Chain[]>([]);
  const ribbonPath = useRef<SVGPathElement>(null);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const N = CHARM_COLLECTION.length;
    const track = { x: 0, v: 0, drag: false, lastX: 0, lastT: 0, auto: reduce ? 0 : -14 };
    let W = el.clientWidth;
    const railY = 46;
    const minX = () => Math.min(0, W - (N - 1) * GAP - GAP * 1.2);
    const maxX = GAP * 0.6;
    track.x = GAP * 0.6;
    // rail — сглаженное положение подвесов, которое и видит физика
    const rail = { x: track.x, v: 0 };
    const ang = new Float32Array(N);
    chains.current = CHARM_COLLECTION.map((_, i) => makeChain(track.x + i * GAP, railY, 2 + (i % 3), 9 * SC, CHARM_MASS_OFFSET * SC));
    let acc = 0;
    let visible = true;
    let stop: (() => void) | null = null;

    const frame = (dt: number, t: number) => {
      // инерция ленты + «резинка» на краях
      if (!track.drag) {
        track.x += (track.v + track.auto) * dt;
        track.v *= Math.pow(0.18, dt);
        const lo = minX();
        if (track.x > maxX) {
          track.x += (maxX - track.x) * (1 - Math.exp(-8 * dt));
          track.auto = -Math.abs(track.auto);
        }
        if (track.x < lo) {
          track.x += (lo - track.x) * (1 - Math.exp(-8 * dt));
          track.auto = Math.abs(track.auto);
        }
      }
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        rail.v += ((track.x - rail.x) * RAIL_K - rail.v * RAIL_C) * STEP;
        rail.x += rail.v * STEP;
        for (let i = 0; i < N; i++) {
          const ax = rail.x + i * GAP;
          if (ax < -GAP * 2 || ax > W + GAP * 2) continue;
          const wind = Math.sin(t / 2200 + i * 0.9) * 12;
          stepChain(chains.current[i], ax, railY, STEP, SIM, wind);
          limitSwing(chains.current[i]);
        }
      }
      for (let i = 0; i < N; i++) {
        const g = nodes.current[i];
        if (!g) continue;
        const ax = rail.x + i * GAP;
        if (ax < -GAP * 2 || ax > W + GAP * 2) {
          g.style.display = "none";
          continue;
        }
        g.style.display = "";
        const c = chains.current[i];
        const pts = c.pts;
        const body = pts[pts.length - 2];
        // угол дополнительно сглаживаем — шарм поворачивается мягко
        ang[i] += (bodyAngle(c) - ang[i]) * (1 - Math.exp(-16 * dt));
        g.setAttribute("transform", `translate(${body.x.toFixed(1)} ${body.y.toFixed(1)}) rotate(${ang[i].toFixed(1)}) scale(${SC})`);
        const path = g.previousElementSibling as SVGPathElement | null;
        if (path) {
          let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
          for (let k = 1; k < pts.length - 1; k++) d += `L${pts[k].x.toFixed(1)} ${pts[k].y.toFixed(1)}`;
          path.setAttribute("d", d);
        }
      }
      // сама лента чуть провисает и «бежит» вместе с треком
      if (ribbonPath.current) {
        const sag = clamp(rail.v * 0.008, -8, 8);
        ribbonPath.current.setAttribute("d", `M-20 ${railY - 6} Q ${W / 2} ${railY + 8 + sag} ${W + 20} ${railY - 6}`);
        ribbonPath.current.style.strokeDashoffset = String(-rail.x);
      }
    };
    const start = () => {
      if (!stop && visible) stop = onFrame(frame);
    };
    const halt = () => {
      stop?.();
      stop = null;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else halt();
    });
    io.observe(el);

    // перетаскивание ленты
    const down = (e: PointerEvent) => {
      if (e.button > 0) return;
      track.drag = true;
      track.lastX = e.clientX;
      track.lastT = performance.now();
      track.v = 0;
      el.setPointerCapture(e.pointerId);
      el.dataset.drag = "1";
    };
    const move = (e: PointerEvent) => {
      if (!track.drag) return;
      const now = performance.now();
      const dx = e.clientX - track.lastX;
      const dt = Math.max(0.008, (now - track.lastT) / 1000);
      let nx = track.x + dx;
      // резинка за краями
      if (nx > maxX) nx = track.x + dx * 0.35;
      if (nx < minX()) nx = track.x + dx * 0.35;
      track.x = nx;
      track.v = clamp(track.v * 0.6 + (dx / dt) * 0.4, -VMAX, VMAX);
      track.lastX = e.clientX;
      track.lastT = now;
    };
    const up = () => {
      track.drag = false;
      delete el.dataset.drag;
    };
    // колёсико/тачпад: горизонтальный жест или Shift+колёсико
    const wheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!d) return;
      e.preventDefault();
      track.v = clamp(track.v - d * 12, -VMAX, VMAX);
    };
    const resize = () => (W = el.clientWidth);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("resize", resize);
    (el as HTMLDivElement & { __push?: (v: number) => void }).__push = (v) => (track.v += v);
    start();
    return () => {
      halt();
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const push = (v: number) => (root.current as (HTMLDivElement & { __push?: (v: number) => void }) | null)?.__push?.(v);

  return (
    <section className={`section pat pat--bugs ${s.section}`}>
      <div className={`container ${s.head}`} data-reveal>
        <div>
          <p className="eyebrow">коллекция шармов</p>
          <h2 className="h2">Маленькие мелочи</h2>
          <p className="lead">Потяните ленту — шармы закачаются. Любой можно повесить на свой блокнот в конструкторе.</p>
        </div>
        <div className={s.arrows}>
          <button onClick={() => push(620)} aria-label="Прокрутить влево">
            ←
          </button>
          <button onClick={() => push(-620)} aria-label="Прокрутить вправо">
            →
          </button>
        </div>
      </div>
      <div ref={root} className={s.stage} aria-label="Шармы, лента прокручивается перетаскиванием">
        <svg ref={svg} className={s.svg} aria-hidden>
          <path ref={ribbonPath} className={s.ribbon} />
          {CHARM_COLLECTION.map((c, i) => (
            <g key={`${c.id}-${i}`}>
              <path className={s.chain} />
              <g
                ref={(el) => void (nodes.current[i] = el)}
                className={s.charm}
                style={{ display: "none" }}
              >
                <CharmArt id={c.id} />
                <g transform="translate(0 52) scale(0.52)">
                  <rect x="-46" y="0" width="92" height="38" rx="5" className={s.tag} />
                  <text x="0" y="16" textAnchor="middle" className={s.tagName}>
                    {c.name}
                  </text>
                  <text x="0" y="31" textAnchor="middle" className={s.tagPrice}>
                    {rub(c.price)}
                  </text>
                </g>
              </g>
            </g>
          ))}
        </svg>
      </div>
      <div className="container">
        <Link href="/constructor" className="btn btn--burgundy">
          Повесить на свой блокнот
        </Link>
      </div>
    </section>
  );
}
