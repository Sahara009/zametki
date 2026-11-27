"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { clamp, damp, onFrame, prefersReducedMotion } from "@/lib/motion";
import TornEdge from "../paper/TornEdge";
import { applyPeel, nearestCorner, type Corner } from "./peel";
import s from "./Scrapbook.module.css";

/**
 * Скрапбук-разворот: 8 находок бренда можно перетащить из коробочки на страницы,
 * повернуть (колёсико / двойной клик / клавиши Q и E) и оставить — раскладка запоминается.
 */

type ItemId = "bug" | "spiral" | "stamp" | "ring" | "postcard" | "ticket" | "polaroid" | "note";
interface Placed {
  x: number; // доли разворота 0..1
  y: number;
  r: number;
  z: number;
}

const ITEMS: { id: ItemId; w: number; label: string }[] = [
  { id: "polaroid", w: 0.17, label: "полароид" },
  { id: "ticket", w: 0.2, label: "билет" },
  { id: "bug", w: 0.1, label: "наклейка-коровка" },
  { id: "postcard", w: 0.21, label: "открытка" },
  { id: "note", w: 0.16, label: "записка" },
  { id: "spiral", w: 0.09, label: "наклейка-спираль" },
  { id: "stamp", w: 0.12, label: "штамп" },
  { id: "ring", w: 0.11, label: "наклейка-хоровод" },
];
const KEY = "zj-scrap-v1";
const TRAY_SCALE = 0.72;

function Art({ id }: { id: ItemId }) {
  switch (id) {
    case "bug":
      return (
        <div className={`${s.sticker} ${s.round}`} style={{ background: "var(--pink)" }}>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/ladybug.svg)", color: "var(--burgundy)", width: "62%", height: "62%" }} />
        </div>
      );
    case "spiral":
      return (
        <div className={`${s.sticker} ${s.round}`} style={{ background: "var(--burgundy)" }}>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/spiral.svg)", color: "var(--cream)", width: "66%", height: "66%" }} />
        </div>
      );
    case "ring":
      return (
        <div className={`${s.sticker} ${s.round}`} style={{ background: "var(--olive)" }}>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/ill-ring.svg)", color: "var(--burgundy)", width: "76%", height: "76%" }} />
        </div>
      );
    case "stamp":
      return (
        <div className={s.stampArt}>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/logo-stamp.svg)", color: "var(--olive)", width: "100%", height: "100%" }} />
        </div>
      );
    case "postcard":
      return (
        <div className={s.postcard}>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/postcard-girl.svg)", color: "var(--burgundy)", width: "100%", height: "100%" }} />
        </div>
      );
    case "ticket":
      return (
        <div className={s.ticket}>
          <span className="serif caps">билет</span>
          <b className="hand">№ 0025</b>
          <small>ряд 7 · место 12</small>
        </div>
      );
    case "polaroid":
      return (
        <div className={s.polaroid}>
          <div className={s.photo} />
          <span className="hand">лес, июль</span>
        </div>
      );
    case "note":
      return (
        <div className={s.note}>
          <span className="hand">хорошо, что мы это записали</span>
        </div>
      );
  }
}

const tf = (p: { x: number; y: number; r: number; sc: number }) =>
  `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) rotate(${p.r}deg) scale(${p.sc})`;

type Rects = { bw: number; bh: number; sx: number; sy: number; sw: number; sh: number; slots: { x: number; y: number }[] };

export default function Scrapbook() {
  const board = useRef<HTMLDivElement>(null);
  const spread = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const els = useRef(new Map<ItemId, HTMLButtonElement>());
  const [placed, setPlaced] = useState<Partial<Record<ItemId, Placed>>>({});
  const [rects, setRects] = useState<Rects | null>(null);
  const [drag, setDrag] = useState<ItemId | null>(null);
  const [landed, setLanded] = useState<ItemId | null>(null);
  const zTop = useRef(10);

  // ── отклеивание: пружина на «долю отгиба» каждой наклейки ──
  const peels = useRef(new Map<ItemId, { c: Corner; d: number; v: number; t: number }>());
  const peelStop = useRef<(() => void) | null>(null);
  const peelNode = (id: ItemId) => {
    const el = els.current.get(id);
    if (!el) return null;
    return {
      inner: el.querySelector<HTMLElement>("[data-inner]")!,
      wrap: el.querySelector<HTMLElement>("[data-flapwrap]")!,
      flap: el.querySelector<HTMLElement>("[data-flap]")!,
    };
  };
  const runPeel = () => {
    if (peelStop.current || prefersReducedMotion()) return;
    peelStop.current = onFrame((dt) => {
      let busy = false;
      peels.current.forEach((pl, id) => {
        const a = 260 * (pl.t - pl.d) - 20 * pl.v;
        pl.v += a * dt;
        pl.d += pl.v * dt;
        if (Math.abs(pl.t - pl.d) > 0.002 || Math.abs(pl.v) > 0.01) busy = true;
        else {
          pl.d = pl.t;
          pl.v = 0;
        }
        const n = peelNode(id);
        if (n) applyPeel(n.inner, n.wrap, n.flap, pl.c, Math.max(0, pl.d));
      });
      if (!busy) {
        peelStop.current?.();
        peelStop.current = null;
      }
    });
  };
  const peelTo = (id: ItemId, t: number, c?: Corner) => {
    const pl = peels.current.get(id) ?? { c: c ?? 0, d: 0, v: 0, t: 0 };
    if (c !== undefined && (pl.d < 0.02 || c === pl.c)) pl.c = c;
    pl.t = t;
    peels.current.set(id, pl);
    runPeel();
  };
  // угол, ближайший к курсору, в локальных координатах наклейки (с учётом поворота и масштаба)
  const cornerAt = (el: HTMLElement, x: number, y: number, r: number, sc: number): Corner => {
    const inner = el.querySelector<HTMLElement>("[data-inner]")!;
    const b = el.getBoundingClientRect();
    const dx = x - (b.left + b.width / 2);
    const dy = y - (b.top + b.height / 2);
    const a = (-r * Math.PI) / 180;
    const lx = (dx * Math.cos(a) - dy * Math.sin(a)) / sc + inner.offsetWidth / 2;
    const ly = (dx * Math.sin(a) + dy * Math.cos(a)) / sc + inner.offsetHeight / 2;
    return nearestCorner(lx, ly, inner.offsetWidth, inner.offsetHeight);
  };

  // загрузка сохранённой страницы
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw);
        setPlaced(p);
        zTop.current = Math.max(10, ...Object.values(p as Record<string, Placed>).map((v) => v.z)) + 1;
      }
    } catch {}
  }, []);
  const save = (p: Partial<Record<ItemId, Placed>>) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {}
  };

  const measure = useCallback(() => {
    const b = board.current?.getBoundingClientRect();
    const sp = spread.current?.getBoundingClientRect();
    if (!b || !sp) return;
    setRects({
      bw: b.width,
      bh: b.height,
      sx: sp.left - b.left,
      sy: sp.top - b.top,
      sw: sp.width,
      sh: sp.height,
      slots: slots.current.map((el) => {
        const r = el!.getBoundingClientRect();
        return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2 };
      }),
    });
  }, []);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (board.current) ro.observe(board.current);
    return () => ro.disconnect();
  }, [measure]);

  // на телефоне разворот узкий — наклейки делаем крупнее; пусть лучше ложатся друг на друга
  const big = rects && rects.bw < 640 ? 1.75 : 1;
  const posOf = (id: ItemId, i: number, from = placed) => {
    if (!rects) return { x: 0, y: 0, r: 0, sc: 1, z: 1 };
    const p = from[id];
    if (p) return { x: rects.sx + p.x * rects.sw, y: rects.sy + p.y * rects.sh, r: p.r, sc: 1, z: p.z };
    const slot = rects.slots[i];
    // в коробочке предметы того же размера, что и раньше, а на развороте — крупнее (на телефоне)
    return { x: slot.x, y: slot.y, r: ((i * 37) % 13) - 6, sc: TRAY_SCALE / big, z: 1 };
  };

  // ── перетаскивание: предмет отстаёт от пальца и кренится по скорости ──
  const startDrag = (id: ItemId, i: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!rects || e.button > 0) return;
    const el = e.currentTarget;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    const b = board.current!.getBoundingClientRect();
    const start = posOf(id, i);
    const grab = { dx: e.clientX - b.left - start.x, dy: e.clientY - b.top - start.y };
    const cur = { x: start.x, y: start.y, tilt: 0, sc: start.sc };
    const tgt = { x: start.x, y: start.y };
    let lastX = start.x;
    let moved = false;
    const reduce = prefersReducedMotion();
    const z = ++zTop.current;
    el.style.zIndex = String(z + 100);
    setDrag(id);
    peelTo(id, 0.34, cornerAt(el, e.clientX, e.clientY, start.r, start.sc));
    const vel = { x: 0, y: 0 };

    const stop = onFrame((dt) => {
      cur.x = reduce ? tgt.x : damp(cur.x, tgt.x, 22, dt);
      cur.y = reduce ? tgt.y : damp(cur.y, tgt.y, 22, dt);
      const vx = (cur.x - lastX) / Math.max(dt, 0.001);
      lastX = cur.x;
      vel.x = damp(vel.x, vx, 12, dt);
      vel.y = damp(vel.y, (tgt.y - cur.y) * 22, 12, dt);
      cur.tilt = damp(cur.tilt, clamp(vx * 0.012, -14, 14), 10, dt);
      cur.sc = damp(cur.sc, 1.07, 14, dt);
      el.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-50%, -50%) rotate(${(start.r + cur.tilt).toFixed(2)}deg) scale(${cur.sc.toFixed(3)})`;
    });

    const move = (ev: PointerEvent) => {
      const bb = board.current!.getBoundingClientRect();
      tgt.x = ev.clientX - bb.left - grab.dx;
      tgt.y = ev.clientY - bb.top - grab.dy;
      if (Math.abs(tgt.x - start.x) + Math.abs(tgt.y - start.y) > 4) moved = true;
    };
    const up = () => {
      stop();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.style.zIndex = "";
      setDrag(null);
      // бросок: наклейка проезжает по инерции, прежде чем прилипнуть
      tgt.x = tgt.x + clamp(vel.x * 0.09, -120, 120);
      tgt.y = tgt.y + clamp(vel.y * 0.09, -120, 120);
      const inside = tgt.x > rects.sx && tgt.x < rects.sx + rects.sw && tgt.y > rects.sy && tgt.y < rects.sy + rects.sh;
      const next = { ...placed };
      if (!moved && !placed[id]) {
        // просто клик по предмету в коробочке — кладём на случайное место
        next[id] = { x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.6, r: Math.random() * 16 - 8, z };
      } else if (inside) {
        next[id] = {
          x: clamp((tgt.x - rects.sx) / rects.sw, 0.04, 0.96),
          y: clamp((tgt.y - rects.sy) / rects.sh, 0.04, 0.96),
          r: start.r + cur.tilt * 0.4,
          z,
        };
      } else delete next[id];
      // приклеивание: сгиб разглаживается с лёгкой пружиной (чуть позже — когда наклейка «долетит»)
      setTimeout(() => peelTo(id, 0), next[id] ? 260 : 120);
      el.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-50%, -50%) rotate(${start.r + cur.tilt}deg) scale(${cur.sc})`;
      // следующий кадр — React выставит итоговую позицию, CSS-переход доведёт предмет
      requestAnimationFrame(() => {
        const f = posOf(id, i, next);
        el.style.transform = tf(f);
        setPlaced(next);
        save(next);
        if (next[id]) {
          setLanded(id);
          setTimeout(() => setLanded((l) => (l === id ? null : l)), 450);
        }
      });
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  const rotate = (id: ItemId, by: number) => {
    const p = placed[id];
    if (!p) return;
    const next = { ...placed, [id]: { ...p, r: p.r + by } };
    setPlaced(next);
    save(next);
  };

  // колёсико над предметом вращает его (passive:false, чтобы не скроллить страницу)
  useEffect(() => {
    const handlers: [HTMLElement, (e: WheelEvent) => void][] = [];
    els.current.forEach((el, id) => {
      const h = (e: WheelEvent) => {
        if (!placed[id]) return;
        e.preventDefault();
        rotate(id, e.deltaY > 0 ? 6 : -6);
      };
      el.addEventListener("wheel", h, { passive: false });
      handlers.push([el, h]);
    });
    return () => handlers.forEach(([el, h]) => el.removeEventListener("wheel", h));
  });

  const onKey = (id: ItemId) => (e: React.KeyboardEvent) => {
    const p = placed[id];
    if (!p) return;
    const step = 0.03;
    const mv: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (mv[e.key]) {
      e.preventDefault();
      const next = { ...placed, [id]: { ...p, x: clamp(p.x + mv[e.key][0], 0, 1), y: clamp(p.y + mv[e.key][1], 0, 1) } };
      setPlaced(next);
      save(next);
    } else if (e.key === "q" || e.key === "й") rotate(id, -8);
    else if (e.key === "e" || e.key === "у") rotate(id, 8);
    else if (e.key === "Delete" || e.key === "Backspace") {
      const next = { ...placed };
      delete next[id];
      setPlaced(next);
      save(next);
    }
  };

  const clear = () => {
    setPlaced({});
    save({});
  };

  const count = Object.keys(placed).length;

  return (
    <section className={`section ${s.section}`}>
      <TornEdge seed={23} color="var(--pink)" />
      <TornEdge seed={42} color="var(--pink)" side="bottom" />
      <div className="container">
        <header className={s.head} data-reveal>
          <div>
            <p className="eyebrow">скрапбук</p>
            <h2 className="h2">Твоя страница</h2>
          </div>
          <p className={`hand ${s.hint}`}>
            перетащи находки из коробочки на разворот.
            <br />
            <span className={s.hintDesk}>колёсико или двойной клик — повернуть</span>
            <span className={s.hintTouch}>двойной тап — повернуть</span>
          </p>
        </header>

        <div ref={board} className={s.board} data-reveal>
          <div ref={spread} className={s.spread}>
            <div className={`${s.page} ${s.left}`} />
            <div className={`${s.page} ${s.right}`} />
            <div className={s.gutter} />
            {count === 0 && <p className={`hand ${s.empty}`}>здесь пока пусто…</p>}
          </div>

          <div className={s.tray}>
            <p className={`serif caps ${s.trayTitle}`}>коробочка находок</p>
            <div className={s.slots}>
              {ITEMS.map((it, i) => (
                <div key={it.id} ref={(el) => void (slots.current[i] = el)} className={s.slot} />
              ))}
            </div>
            <button className={s.clear} onClick={clear} disabled={!count}>
              очистить страницу
            </button>
          </div>

          {rects &&
            ITEMS.map((it, i) => {
              const p = posOf(it.id, i);
              return (
                <button
                  key={it.id}
                  ref={(el) => {
                    if (el) els.current.set(it.id, el);
                  }}
                  className={s.item}
                  data-placed={placed[it.id] ? "1" : "0"}
                  data-drag={drag === it.id ? "1" : "0"}
                  data-landed={landed === it.id ? "1" : "0"}
                  aria-label={`${it.label}${placed[it.id] ? " — на странице. Стрелки двигают, Q/E поворачивают, Delete убирает" : " — нажмите, чтобы положить на страницу"}`}
                  style={
                    {
                      width: `${it.w * rects.sw * big}px`,
                      zIndex: p.z,
                      transform: tf(p),
                    } as React.CSSProperties
                  }
                  onPointerDown={startDrag(it.id, i)}
                  onPointerMove={(e) => {
                    if (drag || e.pointerType === "touch") return;
                    peelTo(it.id, 0.13, cornerAt(e.currentTarget, e.clientX, e.clientY, p.r, p.sc));
                  }}
                  onPointerLeave={() => drag !== it.id && peelTo(it.id, 0)}
                  onDoubleClick={() => rotate(it.id, 15)}
                  onClick={(e) => {
                    // клавиатура (Enter/Space): положить на страницу
                    if (e.detail === 0 && !placed[it.id]) {
                      const next = { ...placed, [it.id]: { x: 0.25 + Math.random() * 0.5, y: 0.3 + Math.random() * 0.4, r: 0, z: ++zTop.current } };
                      setPlaced(next);
                      save(next);
                    }
                  }}
                  onKeyDown={onKey(it.id)}
                >
                  <span className={s.inner} data-inner>
                    <Art id={it.id} />
                  </span>
                  <span className={s.flapWrap} data-flapwrap aria-hidden>
                    <span className={s.flap} data-flap>
                      <Art id={it.id} />
                    </span>
                  </span>
                </button>
              );
            })}
        </div>
      </div>
    </section>
  );
}
