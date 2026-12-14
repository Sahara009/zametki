"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CHARMS,
  CORDS,
  COLORS,
  DEFAULT_CONFIG,
  EMBOSS_PRICE,
  FORMATS,
  LEATHERS,
  MAX_CHARMS,
  PAPERS,
  PRODUCTS,
  byId,
  type CharmId,
  type NotebookConfig,
  POCKETS,
  MAX_POCKETS,
} from "@/lib/data";
import { priceOf, rub, sanitizeConfig } from "@/lib/pricing";
import { cart } from "@/lib/store";
import { damp, onFrame, prefersReducedMotion } from "@/lib/motion";
import { bodyAngle, DEFAULT_SIM, makeChain, stepChain, type Chain } from "@/lib/physics";
import Notebook from "../notebook/Notebook";
import { CharmArt, CharmIcon, CHARM_MASS_OFFSET } from "../charms/CharmArt";
import MoreCharms from "./MoreCharms";
import s from "./Constructor.module.css";

/**
 * Конструктор v2 (по видео заказчицы):
 *  слева — коробочка с шармами, в центре — блокнот в открытой коробке с цепочкой-подвесом,
 *  справа — чек. Шарм берёшь — он висит на курсоре и качается; отпускаешь у цепочки —
 *  защёлкивается на ближайшее звено. Клик по шарму в коробочке — повесить на свободное звено.
 */

const DRAFT = "zj-constructor-draft";
const SLOTS = 7;
const SLOT_ORDER = [3, 2, 4, 1, 5, 0, 6];
const STEPS = ["Мелочи", "Формат", "Кожа", "Цвет", "Бумага", "Кармашки", "Шнур", "Тиснение"] as const;
const STEP_TITLES = ["выберите свои мелочи", "какой формат?", "из какой кожи?", "какого цвета?", "какая бумага внутри?", "добавим кармашки?", "какого цвета шнур?", "оставим инициалы?"];
const SNAP_PX = 80;
const STEP = 1 / 120;

type Mode = "slot" | "cursor" | "home";
interface Live {
  id: CharmId;
  chain: Chain;
  mode: Mode;
  slot: number;
  ax: number;
  ay: number;
}

// точка на свободной петле шнура-обмотки (в долях блокнота): провисает поперёк обложки
const drape = (t: number) => {
  const x0 = 0.02;
  const x1 = 1.0;
  const y0 = 0.5;
  const y1 = 0.52;
  const sag = 0.22;
  return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + sag * 4 * t * (1 - t) };
};
const loopD = `M${drape(0).x * 100} ${drape(0).y * 100} ${Array.from({ length: 25 }, (_, i) => {
  const p = drape(i / 24);
  return `L${(p.x * 100).toFixed(2)} ${(p.y * 100).toFixed(2)}`;
}).join(" ")}`;
// тугой виток поверх обложки и свободный конец, свисающий справа
const CORD_BAND = "M-1 47 C 30 46.2, 70 46.6, 101 47.4";
const CORD_TAIL = "M100 52 C 106 56, 110 70, 104.5 93";
const slotT = (i: number) => 0.12 + (i / (SLOTS - 1)) * 0.76;

export default function ConstructorView() {
  const [cfg, setCfg] = useState<NotebookConfig>(DEFAULT_CONFIG);
  const [slotOf, setSlotOf] = useState<Partial<Record<CharmId, number>>>({});
  const [step, setStep] = useState(0);
  const [added, setAdded] = useState(false);
  const [toast, setToast] = useState<{ text: string; k: number } | null>(null);
  const [dragId, setDragId] = useState<CharmId | null>(null);
  const [hot, setHot] = useState<number | null>(null);
  const [live, setLive] = useState<CharmId[]>([]); // шармы, которые сейчас в «мире» (висят или летят)

  const world = useRef<HTMLDivElement>(null);
  const worldSvg = useRef<SVGSVGElement>(null);
  const nbWrap = useRef<HTMLDivElement>(null);
  const trayEl = useRef<HTMLElement>(null);
  const slotEls = useRef<(SVGCircleElement | null)[]>([]);
  const cellEls = useRef(new Map<CharmId, HTMLElement>());
  const lives = useRef(new Map<CharmId, Live>());
  const nodes = useRef(new Map<CharmId, { g: SVGGElement | null; p: SVGPathElement | null }>());
  const pointer = useRef({ x: 0, y: 0 });
  const tilt = useRef({ cur: 0, tgt: 0 });
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const slotRef = useRef(slotOf);
  slotRef.current = slotOf;

  // ── пресеты и черновик ──
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    let base: NotebookConfig = DEFAULT_CONFIG;
    try {
      const d = sanitizeConfig(JSON.parse(localStorage.getItem(DRAFT) || "null"));
      if (d) base = d;
    } catch {}
    const prod = q.get("from") ? PRODUCTS.find((p) => p.slug === q.get("from")) : null;
    if (prod) base = prod.config;
    // открыли свою сборку из корзины
    try {
      const fromCart = q.get("cfg") ? sanitizeConfig(JSON.parse(q.get("cfg")!)) : null;
      if (fromCart) base = fromCart;
    } catch {}
    const merged = sanitizeConfig({ ...base, leather: q.get("leather") ?? base.leather, color: q.get("color") ?? base.color });
    if (merged) {
      setCfg(merged);
      const so: Partial<Record<CharmId, number>> = {};
      merged.charms.forEach((id, i) => (so[id] = SLOT_ORDER[i]));
      setSlotOf(so);
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT, JSON.stringify(cfg));
    } catch {}
  }, [cfg]);

  const set = <K extends keyof NotebookConfig>(k: K, v: NotebookConfig[K]) => {
    setAdded(false);
    setCfg((c) => ({ ...c, [k]: v }));
  };
  const say = (text: string) => setToast({ text, k: Date.now() });
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  // ── геометрия: экранные точки → координаты «мира» ──
  const worldPt = (x: number, y: number) => {
    const r = world.current!.getBoundingClientRect();
    return { x: x - r.left, y: y - r.top };
  };
  const slotPt = (i: number) => {
    const el = slotEls.current[i];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return worldPt(r.left + r.width / 2, r.top + r.height / 2);
  };
  const cellPt = (id: CharmId) => {
    const el = cellEls.current.get(id);
    if (!el || !el.isConnected) {
      // на других шагах ячеек нет — шарм возвращается в саму коробочку
      const t = trayEl.current?.getBoundingClientRect();
      return t ? worldPt(t.left + t.width / 2, t.top + 60) : { x: 0, y: 0 };
    }
    const r = el.getBoundingClientRect();
    return worldPt(r.left + r.width / 2, r.top + r.height * 0.28);
  };
  const freeSlots = useCallback(() => {
    const used = new Set(Object.values(slotRef.current));
    return SLOT_ORDER.filter((i) => !used.has(i));
  }, []);
  const scaleNow = () => Math.max(0.9, Math.min(1.7, (nbWrap.current?.clientWidth ?? 220) / 175));

  const spawn = (id: CharmId, from: { x: number; y: number }, mode: Mode, slot = -1) => {
    const sc = scaleNow();
    lives.current.set(id, { id, chain: makeChain(from.x, from.y, 2, 8 * sc, CHARM_MASS_OFFSET * sc), mode, slot, ax: from.x, ay: from.y });
    setLive((l) => (l.includes(id) ? l : [...l, id]));
  };

  // начальная раскладка (из черновика/пресета) — сразу висят на своих звеньях
  useEffect(() => {
    const t = setTimeout(() => {
      cfg.charms.forEach((id) => {
        const sl = slotOf[id];
        if (sl === undefined || lives.current.has(id)) return;
        const p = slotPt(sl);
        if (p) spawn(id, p, "slot", sl);
      });
    }, 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.charms.join(","), slotOf]);

  // ── физика: один цикл на всю сцену ──
  useEffect(() => {
    const reduce = prefersReducedMotion();
    let acc = 0;
    const stop = onFrame((dt, t) => {
      // наклон блокнота за курсором: якоря двигаются → шармы раскачиваются
      tilt.current.cur = damp(tilt.current.cur, tilt.current.tgt, 5, dt);
      if (nbWrap.current) nbWrap.current.style.transform = `rotate(${tilt.current.cur.toFixed(2)}deg)`;
      const sc = scaleNow();
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        lives.current.forEach((L) => {
          let target = { x: L.ax, y: L.ay };
          if (L.mode === "slot") target = slotPt(L.slot) ?? target;
          else if (L.mode === "cursor") target = pointer.current;
          else target = cellPt(L.id);
          const k = L.mode === "cursor" ? 60 : L.mode === "home" ? 9 : 14;
          L.ax = damp(L.ax, target.x, k, STEP);
          L.ay = damp(L.ay, target.y, k, STEP);
          const wind = reduce ? 0 : Math.sin(t / 1400 + L.slot) * 40;
          stepChain(L.chain, L.ax, L.ay, STEP, DEFAULT_SIM, wind);
        });
      }
      // вернувшиеся в коробочку исчезают
      lives.current.forEach((L, id) => {
        if (L.mode === "home") {
          const h = cellPt(id);
          if (Math.hypot(L.ax - h.x, L.ay - h.y) < 6) {
            lives.current.delete(id);
            setLive((l) => l.filter((x) => x !== id));
          }
        }
      });
      // отрисовка
      lives.current.forEach((L, id) => {
        const n = nodes.current.get(id);
        if (!n?.g) return;
        const pts = L.chain.pts;
        const body = pts[pts.length - 2];
        n.g.setAttribute("transform", `translate(${body.x.toFixed(1)} ${body.y.toFixed(1)}) rotate(${bodyAngle(L.chain).toFixed(1)}) scale(${sc})`);
        let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
        for (let i = 1; i < pts.length - 1; i++) d += `L${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
        n.p?.setAttribute("d", d);
        n.g.style.visibility = "visible";
      });
    });
    return stop;
  }, []);

  // ── перетаскивание ──
  const nearestFree = (x: number, y: number, except?: CharmId) => {
    const used = new Set(Object.entries(slotRef.current).filter(([k]) => k !== except).map(([, v]) => v));
    let best = -1;
    let bd = Infinity;
    for (let i = 0; i < SLOTS; i++) {
      if (used.has(i)) continue;
      const p = slotPt(i);
      if (!p) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return { slot: best, dist: bd };
  };

  const attach = (id: CharmId, slot: number) => {
    setAdded(false);
    setSlotOf((so) => ({ ...so, [id]: slot }));
    setCfg((c) => (c.charms.includes(id) ? c : { ...c, charms: [...c.charms, id] }));
    const L = lives.current.get(id);
    if (L) {
      L.mode = "slot";
      L.slot = slot;
    }
    say(`${CHARMS.find((c) => c.id === id)?.name} — теперь на вашем блокноте`);
  };
  const detach = (id: CharmId) => {
    setAdded(false);
    setSlotOf((so) => {
      const n = { ...so };
      delete n[id];
      return n;
    });
    setCfg((c) => ({ ...c, charms: c.charms.filter((x) => x !== id) }));
    const L = lives.current.get(id);
    if (L) L.mode = "home";
  };

  const beginDrag = (id: CharmId, e: React.PointerEvent) => {
    if (e.button > 0) return;
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY };
    pointer.current = worldPt(e.clientX, e.clientY);
    let moved = false;
    const isOn = cfgRef.current.charms.includes(id);
    if (!isOn && cfgRef.current.charms.length >= MAX_CHARMS) {
      say(`Можно до ${MAX_CHARMS} шармов — снимите один, чтобы повесить новый`);
      return;
    }
    let lastOver = false;
    const mv = (ev: PointerEvent) => {
      pointer.current = worldPt(ev.clientX, ev.clientY);
      lastOver = overNotebook(ev.clientX, ev.clientY);
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) {
        moved = true;
        setDragId(id);
        if (!lives.current.has(id)) spawn(id, cellPt(id), "cursor");
        const L = lives.current.get(id)!;
        L.mode = "cursor";
        if (isOn) {
          // сняли с цепочки — звено освободилось
          setSlotOf((so) => {
            const n = { ...so };
            delete n[id];
            return n;
          });
        }
      }
      if (moved) {
        const n = nearestFree(pointer.current.x, pointer.current.y + 20, id);
        setHot(overNotebook(ev.clientX, ev.clientY) || n.dist < SNAP_PX * scaleNow() ? n.slot : null);
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      setDragId(null);
      setHot(null);
      if (!moved) {
        // просто клик ничего не вешает: шарм нужно взять и поднести к блокноту
        if (!isOn) say("Возьмите шарм и поднесите его к блокноту 🐞");
        return;
      }
      const n = nearestFree(pointer.current.x, pointer.current.y + 20, id);
      if (n.slot >= 0 && (lastOver || n.dist < SNAP_PX * scaleNow())) attach(id, n.slot);
      else detach(id);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // курсор над блокнотом (с запасом) — шарм притянется к ближайшему звену
  const overNotebook = (x: number, y: number) => {
    const r = nbWrap.current?.getBoundingClientRect();
    if (!r) return false;
    const pad = 50;
    return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
  };
  // клавиатура: Enter/Space по ячейке вешает шарм на свободное звено
  const keyAttach = (id: CharmId) => {
    if (cfgRef.current.charms.includes(id)) return detach(id);
    if (cfgRef.current.charms.length >= MAX_CHARMS) return say(`Можно до ${MAX_CHARMS} шармов`);
    const free = freeSlots();
    if (!free.length) return;
    spawn(id, cellPt(id), "slot", free[0]);
    attach(id, free[0]);
  };

  // курсор над сценой — лёгкий наклон блокнота
  const onSceneMove = (e: React.PointerEvent) => {
    const r = nbWrap.current?.getBoundingClientRect();
    if (!r) return;
    const nx = (e.clientX - (r.left + r.width / 2)) / r.width;
    tilt.current.tgt = Math.max(-3, Math.min(3, nx * 3.5));
  };

  const price = priceOf(cfg);
  const fmt = byId(FORMATS, cfg.format)!;
  const leather = LEATHERS.find((l) => l.id === cfg.leather)!;
  const color = byId(COLORS, cfg.color)!;
  const base =
    price -
    cfg.charms.reduce((a, id) => a + (CHARMS.find((c) => c.id === id)?.price ?? 0), 0) -
    (cfg.pockets ?? []).reduce((a, id) => a + (POCKETS.find((x) => x.id === id)?.price ?? 0), 0) -
    (cfg.initials ? EMBOSS_PRICE : 0);

  const addToCart = () => {
    cart.add({ kind: "custom", title: `Свой блокнот · ${fmt.name}`, price, config: cfg });
    setAdded(true);
    say("Сложили в коробку — она в корзине");
  };

  const letter = (cfg.initials || "z").slice(0, 1);
  const cordHex = byId(CORDS, cfg.cord)?.hex ?? CORDS[0].hex;
  const [now, setNow] = useState("");
  useEffect(() => {
    const f = () => setNow(new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date()));
    f();
    const t = setInterval(f, 30000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className={`${s.page} paper-grain`}>
      <header className={`container ${s.top}`}>
        <div>
          <p className="eyebrow">конструктор</p>
          <h1 className="h2">Соберите свой блокнот</h1>
        </div>
        {/* на телефоне — нижняя панель с ценой и кнопкой */}
        <div className={s.pill} data-cbar>
          <span>
            ваш блокнот <b>{rub(price)}</b>
          </span>
          {added ? (
            <Link href="/cart" className={`btn btn--pink ${s.pillBtn}`}>
              в корзину →
            </Link>
          ) : (
            <button className={`btn btn--pink ${s.pillBtn}`} onClick={addToCart}>
              в коробку
            </button>
          )}
        </div>
      </header>

      <div ref={world} className={`container ${s.scene}`} onPointerMove={onSceneMove} onPointerLeave={() => (tilt.current.tgt = 0)}>
        {/* ── коробочка шармов ── */}
        <section ref={trayEl} className={s.tray} aria-label="Шарм и характеристики">
          <div className={s.stepper} role="tablist" aria-label="Шаги">
            {STEPS.map((t, i) => (
              <button key={t} role="tab" aria-selected={step === i} className={s.dot} data-on={step === i ? "1" : "0"} data-done={i < step ? "1" : "0"} onClick={() => setStep(i)} title={t}>
                <span>{i + 1}</span>
              </button>
            ))}
          </div>
          <p key={`t${step}`} className={`hand ${s.trayTitle}`}>
            {STEP_TITLES[step]}
          </p>
          {step === 0 ? (
            <div key="cells" className={s.stepBody}>
            <div className={s.cells}>
              {CHARMS.map((c) => {
                const on = cfg.charms.includes(c.id);
                return (
                  <button
                    key={c.id}
                    ref={(el) => {
                      if (el) cellEls.current.set(c.id, el);
                    }}
                    className={s.cell}
                    data-on={on ? "1" : "0"}
                    data-away={live.includes(c.id) ? "1" : "0"}
                    onPointerDown={(e) => beginDrag(c.id, e)}
                    onClick={(e) => e.detail === 0 && keyAttach(c.id)}
                    aria-pressed={on}
                    aria-label={`${c.name}, ${rub(c.price)}${on ? " — на блокноте" : " — перетащите на блокнот"}`}
                  >
                    <span className={s.cellIcon}>
                      <CharmIcon id={c.id} letter={letter} size={52} />
                    </span>
                    <b>{c.name}</b>
                    <small>{rub(c.price)}</small>
                    {on && <span className={s.badge}>✓</span>}
                  </button>
                );
              })}
            </div>
            {/* остальные шармы — одной общей фотографией, выбор словами в заказ */}
            <MoreCharms note={cfg.charmNote ?? ""} onChange={(v) => set("charmNote", v)} />
            </div>
          ) : (
            <div key={step} className={`${s.sheet} ${s.stepBody}`}>
              {step === 1 && (
                <div className={s.row}>
                  {FORMATS.map((f) => (
                    <button key={f.id} className={s.opt} data-on={cfg.format === f.id ? "1" : "0"} onClick={() => set("format", f.id)}>
                      <span className={s.fmtIcon} style={{ ["--r" as string]: f.ratio }} />
                      <b>{f.name}</b>
                      <small>{f.size}</small>
                      <em>от {rub(f.basePrice)}</em>
                    </button>
                  ))}
                </div>
              )}
              {step === 2 && (
                <div className={s.row}>
                  {LEATHERS.map((l) => (
                    <button key={l.id} className={s.opt} data-on={cfg.leather === l.id ? "1" : "0"} onClick={() => set("leather", l.id)}>
                      <span className={s.sw}>
                        <Notebook config={{ ...cfg, leather: l.id, cord: "", initials: "", charms: [] }} />
                      </span>
                      <b>{l.name}</b>
                      <small>{l.note}</small>
                      <em>{l.priceDelta ? `+${rub(l.priceDelta)}` : "включено"}</em>
                    </button>
                  ))}
                </div>
              )}
              {step === 3 && (
                <div className={s.row}>
                  {COLORS.map((c) => (
                    <button
                      key={c.id}
                      className={s.color}
                      data-on={cfg.color === c.id ? "1" : "0"}
                      onClick={() => set("color", c.id)}
                      style={{ ["--c" as string]: c.hex, ["--t" as string]: c.thread }}
                    >
                      <span />
                      <small>{c.name}</small>
                    </button>
                  ))}
                </div>
              )}
              {step === 4 && (
                <div className={s.row}>
                  {PAPERS.map((p) => (
                    <button key={p.id} className={s.opt} data-on={cfg.paper === p.id ? "1" : "0"} onClick={() => set("paper", p.id)}>
                      <span className={s.paperIcon} data-p={p.id} />
                      <b>{p.name}</b>
                      {p.note && <small>{p.note}</small>}
                      <em>{p.priceDelta ? `+${rub(p.priceDelta)}` : "включено"}</em>
                    </button>
                  ))}
                </div>
              )}
              {step === 5 && (
                <div className={s.row}>
                  {POCKETS.map((pk) => {
                    const on = (cfg.pockets ?? []).includes(pk.id);
                    const full = !on && (cfg.pockets ?? []).length >= MAX_POCKETS;
                    return (
                      <button
                        key={pk.id}
                        className={s.opt}
                        data-on={on ? "1" : "0"}
                        disabled={full}
                        aria-pressed={on}
                        onClick={() => {
                          setAdded(false);
                          setCfg((c) => {
                            const cur = c.pockets ?? [];
                            return { ...c, pockets: on ? cur.filter((x) => x !== pk.id) : [...cur, pk.id] };
                          });
                        }}
                      >
                        <span className={s.pocketIcon} data-k={pk.kind} />
                        <b>{pk.name}</b>
                        <small>{pk.note}</small>
                        <em>{on ? "✓ внутри · " : "+"}{rub(pk.price)}</em>
                      </button>
                    );
                  })}
                  <p className={s.cordNote}>можно выбрать до {MAX_POCKETS} — они вкладываются под обложку</p>
                </div>
              )}
              {step === 6 && (
                <div className={s.row}>
                  {CORDS.map((c) => (
                    <button
                      key={c.id}
                      className={`${s.color} ${s.cordSw}`}
                      data-on={cfg.cord === c.id ? "1" : "0"}
                      onClick={() => set("cord", c.id)}
                      style={{ ["--c" as string]: c.hex }}
                    >
                      <span />
                      <small>{c.name}</small>
                    </button>
                  ))}
                  <p className={s.cordNote}>длинный кожаный шнур оборачивается вокруг блокнота — на нём и висят шармы</p>
                </div>
              )}
              {step === 7 && (
                <div className={s.emboss}>
                  <label htmlFor="initials">Инициалы или короткий знак — до 3 символов</label>
                  <input
                    id="initials"
                    className={s.input}
                    value={cfg.initials}
                    maxLength={3}
                    placeholder="А.К."
                    onChange={(e) => set("initials", e.target.value.replace(/[^\p{L}\p{N}.&]/gu, "").toUpperCase().slice(0, 3))}
                  />
                  <small>{cfg.initials ? `+${rub(EMBOSS_PRICE)}` : "без тиснения — бесплатно"}</small>
                </div>
              )}
            </div>
          )}
          <div className={s.stepNav}>
            <button className={s.stepBtn} onClick={() => setStep((v) => Math.max(0, v - 1))} disabled={step === 0}>
              ← назад
            </button>
            <span className={s.stepName}>{STEPS[step]}</span>
            <button className={s.stepBtn} onClick={() => setStep((v) => Math.min(STEPS.length - 1, v + 1))} disabled={step === STEPS.length - 1}>
              дальше →
            </button>
          </div>
        </section>

        {/* ── открытая коробка с блокнотом ── */}
        <section className={s.box} aria-label="Ваш блокнот">

          <div className={s.tray2}>
            <div ref={nbWrap} className={s.nbWrap}>
              {/* кармашки-вкладыши выглядывают из-под обложки сверху */}
              <div className={s.pockets} aria-hidden>
                {(cfg.pockets ?? []).map((id, i) => {
                  const pk = POCKETS.find((x) => x.id === id);
                  return pk ? <span key={id} className={s.pocket} data-k={pk.kind} style={{ ["--i" as string]: i }} /> : null;
                })}
              </div>
              <Notebook config={{ ...cfg, charms: [] }} noCord className={s.nbTop} />
              {/* шнур-обмотка: тугой виток по обложке, свободная петля (на ней шармы) и хвостик */}
              <svg className={s.drape} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden style={{ ["--cord" as string]: cordHex }}>
                {[CORD_BAND, loopD, CORD_TAIL].map((d, i) => (
                  <g key={i}>
                    <path className={s.cordBase} d={d} vectorEffect="non-scaling-stroke" />
                    <path className={s.cordTwist} d={d} vectorEffect="non-scaling-stroke" />
                  </g>
                ))}
                <path className={s.cordKnot} d="M104.5 93 l0 0.01" vectorEffect="non-scaling-stroke" />
              </svg>
              {Array.from({ length: SLOTS }, (_, i) => {
                const p = drape(slotT(i));
                const used = Object.values(slotOf).includes(i);
                return (
                  <svg
                    key={i}
                    className={s.slot}
                    data-hot={hot === i ? "1" : "0"}
                    data-show={dragId ? "1" : "0"}
                    data-used={used ? "1" : "0"}
                    style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                    viewBox="-10 -10 20 20"
                    aria-hidden
                  >
                    <circle ref={(el) => void (slotEls.current[i] = el)} r="4" />
                  </svg>
                );
              })}
            </div>
          </div>
          <p className={`hand ${s.hint}`}>{dragId ? "отпустите у шнура — шарм повиснет на нём" : "тяните шарм из коробочки на шнур"}</p>
        </section>

        {/* ── чек ── */}
        <section className={s.receipt} aria-label="Чек">
          {/* кассовый аппарат: чек «выползает» из щели и растёт с каждой строкой */}
          <div className={s.printer} aria-hidden>
            <span className={s.printerLed} />
            <span className={s.printerSlot} />
          </div>
          <div className={s.roll}>
            <div className={s.paper}>
              <p className={s.rHead}>
                <span className={`mask ${s.rLogo}`} style={{ ["--m" as string]: "url(/brand/ladybug.svg)" }} />
                ZAMETKI.JOURNAL
              </p>
              <p className={s.rCenter}>мастерская кожаных блокнотов</p>
              <p className={s.rCenter}>г. Москва · zametki.journal</p>
              <p className={s.rDash} />
              <p className={s.rMeta}>
                <span>КАССОВЫЙ ЧЕК № {String(1000 + cfg.charms.length * 7 + (cfg.initials ? 3 : 0)).padStart(5, "0")}</span>
                <span suppressHydrationWarning>{now}</span>
              </p>
              <p className={s.rMeta}>
                <span>ПРИХОД</span>
                <span>кассир: Коровка</span>
              </p>
              <p className={s.rDash} />
              <ul className={s.rLines}>
                <li>
                  <span>
                    БЛОКНОТ {fmt.name.toUpperCase()}
                    <small>
                      {leather.name.toLowerCase()} · {color.name.toLowerCase()}
                    </small>
                    <small>шнур-обмотка · {(byId(CORDS, cfg.cord)?.name ?? "").toLowerCase()}</small>
                    <small>1 × {rub(base)}</small>
                  </span>
                  <b>{rub(base)}</b>
                </li>
                {(cfg.pockets ?? []).map((id) => {
                  const pk = POCKETS.find((x) => x.id === id);
                  if (!pk) return null;
                  return (
                    <li key={`pk-${id}`} className={s.printed}>
                      <span>
                        КАРМАШЕК «{pk.name.toUpperCase()}»<small>1 × {rub(pk.price)}</small>
                      </span>
                      <b>{rub(pk.price)}</b>
                    </li>
                  );
                })}
                {cfg.initials && (
                  <li className={s.printed}>
                    <span>
                      ТИСНЕНИЕ «{cfg.initials}»<small>1 × {rub(EMBOSS_PRICE)}</small>
                    </span>
                    <b>{rub(EMBOSS_PRICE)}</b>
                  </li>
                )}
                {cfg.charmNote && (
                  <li className={s.printed}>
                    <span>
                      ШАРМЫ С ФОТО<small>«{cfg.charmNote}»</small>
                    </span>
                    <b>по согл.</b>
                  </li>
                )}
                {cfg.charms.map((id) => {
                  const c = CHARMS.find((x) => x.id === id)!;
                  return (
                    <li key={id} className={s.printed}>
                      <span>
                        ШАРМ «{c.name.toUpperCase()}»<small>1 × {rub(c.price)}</small>
                      </span>
                      <b>{rub(c.price)}</b>
                    </li>
                  );
                })}
              </ul>
              <p className={s.rDash} />
              <p className={s.rTotal}>
                <span>ИТОГ</span>
                <b>{rub(price)}</b>
              </p>
              <p className={s.rMeta}>
                <span>шармов</span>
                <span>
                  {cfg.charms.length} / {MAX_CHARMS}
                </span>
              </p>
              <p className={s.rDash} />
              <p className={s.barcode} aria-hidden />
              <p className={s.rCenter}>спасибо, что вы с нами ♡</p>
              <p className={`hand ${s.rHand}`}>хорошо, что мы это записали</p>
            </div>
          </div>
          {added ? (
            <Link href="/cart" className={`btn ${s.rBtn}`}>
              в корзине → оформить
            </Link>
          ) : (
            <button className={`btn ${s.rBtn}`} onClick={addToCart}>
              Сложить в коробку
            </button>
          )}
        </section>

        {/* мир шармов: висят и летают поверх всей сцены */}
        <svg ref={worldSvg} className={s.world} aria-hidden>
          {live.map((id) => (
            <g key={id}>
              <path
                ref={(el) => {
                  const n = nodes.current.get(id) ?? { g: null, p: null };
                  n.p = el;
                  nodes.current.set(id, n);
                }}
                className={s.chain}
              />
              <g
                ref={(el) => {
                  const n = nodes.current.get(id) ?? { g: null, p: null };
                  n.g = el;
                  nodes.current.set(id, n);
                }}
                className={s.charm}
                data-drag={dragId === id ? "1" : "0"}
                onPointerDown={(e) => beginDrag(id, e)}
              >
                <CharmArt id={id} letter={letter} />
              </g>
            </g>
          ))}
        </svg>
      </div>



      {toast && (
        <p key={toast.k} className={s.toast} role="status">
          {toast.text}
        </p>
      )}
    </div>
  );
}
