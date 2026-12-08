"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ADVENT,
  ART,
  GIFTS,
  OPENED_KEY,
  PROMO_KEY,
  dayLabel,
  isSeason,
  phase as phaseOf,
  todayDay,
  validUntilLabel,
  type Gift,
} from "@/lib/advent";
import { prefersReducedMotion } from "@/lib/motion";
import OrnamentEdge from "../paper/OrnamentEdge";
import s from "./Advent.module.css";

/**
 * Адвент-календарь — «шкафчик с ящичками».
 *
 * Режиссура (по vizavi-motion: варианты → выбор):
 *  открытие окошка — 1) дверца на петлях; 2) **ключ с крючка летит к замочной скважине, входит,
 *  поворачивается (видим его ребром) — щелчок — ящичек выдвигается, из него поднимается билетик**;
 *  3) отклеить наклейку; 4) вскрыть конверт. Выбран 2: ключ — новый элемент стиля, и он даёт
 *  действию «вес» и причину (открываешь своим ключиком), а не просто клик.
 *  Билетик вылетает из ящичка и разворачивается в центр — одна непрерывная траектория,
 *  без смены сцены. Всё — transform/opacity, Web Animations API, без библиотек.
 *
 * Правило: в день можно открыть одно окошко — сегодняшнее. Пропущенные дни закрываются,
 * будущие откроются в свой день. Что открыто — помним в этом браузере.
 */

type Phase = ReturnType<typeof phaseOf>;
type Ticket = { gift: Gift; from: DOMRect | null };

const DEV = process.env.NODE_ENV !== "production";

function readOpened(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(OPENED_KEY) || "[]");
    return Array.isArray(v) ? v.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

export default function AdventCabinet({ serverSeason }: { serverSeason: boolean }) {
  const [show, setShow] = useState(serverSeason);
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(0);
  const [ph, setPh] = useState<Phase>("before");
  const [opened, setOpened] = useState<number[]>([]);
  const [busy, setBusy] = useState(0);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null);
  const keyRef = useRef<HTMLSpanElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // в браузере — своя дата (по Москве); для проверки в разработке: ?advent-day=12
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const force = q.get("advent") === "preview";
    const devDay = DEV ? Number(q.get("advent-day")) || 0 : 0;
    setShow(force || devDay > 0 || isSeason());
    setToday(devDay || todayDay());
    setPh(devDay ? "during" : phaseOf());
    setOpened(readOpened());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const stateOf = useCallback(
    (d: number) => {
      if (!ready) return "future";
      if (opened.includes(d) && (d <= today || ph === "after")) return "opened";
      if (ph === "after" || (ph === "during" && d < today)) return "missed";
      if (ph === "during" && d === today) return "today";
      return "future";
    },
    [ready, opened, today, ph],
  );

  const markOpened = (d: number) => {
    const next = [...new Set([...readOpened(), d])];
    try {
      localStorage.setItem(OPENED_KEY, JSON.stringify(next));
    } catch {}
    setOpened(next);
  };

  /**
   * Открытие окошка — раскадровка v2 (vizavi-motion: у каждого бита свой выбор и тайминг).
   *
   *  A · замах (0–220 мс): ключ снимается с крючка — приподнимается, отклоняется назад, лента натягивается.
   *      варианты: сразу лететь / дрожь / **замах-отрыв** → выбран замах: без него полёт «из ниоткуда».
   *  B · полёт (220–1000): дуга через верх, ключ наклонён по ходу движения, к концу встаёт бородкой вниз
   *      и уменьшается до размера скважины. варианты: прямая / телепорт / **дуга с наклоном по касательной**.
   *  C · вставка (1000–1260): ключ входит в скважину — часть, ушедшая в замок, скрыта маской,
   *      поэтому он правда «уходит внутрь», а не накрывает ящик сверху.
   *  D · поворот (1260–1640): поворот на 90° в плоскости с перекрутом и отскоком; в конце — щелчок:
   *      встряска ящичка, искры из скважины. варианты: ребром (rotateY, было — читалось плоско) / **в плоскости**.
   *  E · ящичек выдвигается (1640–2100), ключ уезжает вместе с ним и гаснет; из щели пробивается тёплый свет.
   *  F · билетик (дальше — в TicketModal): поднимается из щели рубашкой вверх, летит к центру и переворачивается.
   */
  const unlock = async (drawer: HTMLElement, d: number) => {
    const key = keyRef.current;
    const hole = drawer.querySelector<HTMLElement>("[data-hole]");
    if (!key || !hole || prefersReducedMotion()) return;
    const kr = key.getBoundingClientRect();
    const hr = hole.getBoundingClientRect();
    const dr = drawer.getBoundingClientRect();
    const kw = key.offsetWidth,
      kh = key.offsetHeight;
    // клон ключа без покачивания, на том же месте
    const left0 = kr.left + kr.width / 2 - kw / 2;
    const top0 = kr.top + kr.height / 2 - kh / 2;
    const fly = key.cloneNode(true) as HTMLSpanElement;
    fly.classList.add(s.flyKey);
    Object.assign(fly.style, { left: `${left0}px`, top: `${top0}px`, width: `${kw}px`, height: `${kh}px` });
    document.body.appendChild(fly);
    key.style.visibility = "hidden";

    // опорная точка — место, где ключ входит в замок (на стержне над бородкой)
    const OX = 0.47,
      OY = 0.8,
      TIP = 0.975;
    fly.style.transformOrigin = `${OX * 100}% ${OY * 100}%`;
    const ox = left0 + kw * OX,
      oy = top0 + kh * OY;
    const sc = Math.max(0.12, (dr.height * 1.7) / (kh * OY));
    const hx = hr.left + hr.width / 2,
      hy = hr.top + hr.height * 0.45;
    const tx = hx - ox,
      ty = hy - oy;
    const depth = (TIP - OY) * kh * sc; // на сколько стержень уходит в замок
    const T = (x: number, y: number, r: number, k: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${k.toFixed(3)})`;
    const dirSign = tx >= 0 ? -1 : 1; // наклон «по ходу» к цели
    const peakY = Math.min(ty * 0.45, ty - 110, -50);

    // A + B: замах и полёт по дуге
    await fly.animate(
      [
        { transform: T(0, 0, 0, 1), offset: 0 },
        { transform: T(-dirSign * -10, -16, dirSign * -10, 1.06), offset: 0.18, easing: "cubic-bezier(.3,0,.2,1)" },
        { transform: T(tx * 0.42, peakY, dirSign * 32, (1 + sc) * 0.55), offset: 0.55, easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: T(tx * 0.9, ty - depth - 30, dirSign * 6, sc * 1.04), offset: 0.85, easing: "cubic-bezier(.2,.6,.3,1)" },
        { transform: T(tx, ty - depth, 0, sc) },
      ],
      { duration: 1000, fill: "forwards" },
    ).finished;

    // C: вставка — то, что ушло в замок, прячем маской (в координатах самого ключа)
    const hideFrom = (1 - OY) * 100;
    await fly.animate(
      [
        { transform: T(tx, ty - depth, 0, sc), clipPath: `inset(0 0 ${((1 - TIP) * 100).toFixed(2)}% 0)` },
        { transform: T(tx, ty + 2, 0, sc), clipPath: `inset(0 0 ${hideFrom.toFixed(2)}% 0)`, offset: 0.85 },
        { transform: T(tx, ty, 0, sc), clipPath: `inset(0 0 ${hideFrom.toFixed(2)}% 0)` },
      ],
      { duration: 260, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" },
    ).finished;
    fly.style.clipPath = `inset(0 0 ${hideFrom}% 0)`;

    // D: поворот с перекрутом и отскоком
    await fly.animate(
      [
        { transform: T(tx, ty, 0, sc), offset: 0 },
        { transform: T(tx, ty, -8, sc), offset: 0.18, easing: "cubic-bezier(.5,0,.2,1)" },
        { transform: T(tx, ty, 100, sc), offset: 0.72, easing: "cubic-bezier(.3,0,.3,1)" },
        { transform: T(tx, ty, 88, sc), offset: 0.88 },
        { transform: T(tx, ty, 90, sc) },
      ],
      { duration: 380, fill: "forwards" },
    ).finished;

    // щелчок: встряска ящичка и искры из скважины
    drawer.dataset.click = "1";
    sparks(hx, hy);
    await new Promise((r) => setTimeout(r, 120));

    // E: ящичек выдвигается, ключ едет вместе с ним и гаснет
    drawer.dataset.glow = "1";
    markOpened(d);
    const slide = dr.height * 0.18;
    fly
      .animate(
        [
          { transform: T(tx, ty, 90, sc), opacity: 1 },
          { transform: T(tx, ty + slide, 90, sc * 1.03), opacity: 1, offset: 0.55 },
          { transform: T(tx, ty + slide + 6, 90, sc * 1.03), opacity: 0 },
        ],
        { duration: 560, easing: "cubic-bezier(.34,1.3,.64,1)", fill: "forwards" },
      )
      .finished.then(() => fly.remove());
    await new Promise((r) => setTimeout(r, 380));

    // ключ возвращается на крючок, пока читают билетик
    setTimeout(() => {
      key.style.visibility = "";
      key.animate(
        [
          { opacity: 0, transform: "translateY(-22px) rotate(-10deg)" },
          { opacity: 1, transform: "translateY(3px) rotate(5deg)", offset: 0.6 },
          { opacity: 1, transform: "none" },
        ],
        { duration: 900, easing: "cubic-bezier(.34,1.36,.64,1)" },
      );
    }, 1400);
  };

  /** искры из скважины в момент щелчка */
  const sparks = (x: number, y: number) => {
    for (let i = 0; i < 9; i++) {
      const p = document.createElement("span");
      p.className = s.spark;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      document.body.appendChild(p);
      const a = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
      const r = 26 + Math.random() * 22;
      p.animate(
        [
          { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(.2)`, opacity: 0 },
        ],
        { duration: 520 + Math.random() * 200, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" },
      ).finished.then(() => p.remove());
    }
  };

  const onDrawer = async (d: number, e: React.MouseEvent<HTMLButtonElement>) => {
    const drawer = e.currentTarget;
    const st = stateOf(d);
    const gift = GIFTS.find((g) => g.day === d);
    if (busy || !gift) return;
    if (st === "future") {
      drawer.dataset.shake = String(Date.now());
      setToast({ text: ph === "during" || ph === "before" ? `это окошко откроется ${dayLabel(d)}` : "календарь уже закрылся", n: d });
      return;
    }
    if (st === "missed") {
      drawer.dataset.shake = String(Date.now());
      setToast({ text: `${dayLabel(d)} уже прошло — окошко закрылось`, n: d });
      return;
    }
    if (st === "today") {
      setBusy(d);
      await unlock(drawer, d);
      markOpened(d);
      setBusy(0);
    }
    setTicket({ gift, from: drawer.getBoundingClientRect() });
  };

  if (!show) return null;

  const cells = Array.from({ length: ADVENT.days }, (_, i) => i + 1);
  const todayGiftOpened = today > 0 && opened.includes(today);

  return (
    <section id="advent" className={s.advent} aria-labelledby="advent-title">
      <OrnamentEdge side="top" />
      <OrnamentEdge side="bottom" />
      <div className={`container ${s.inner}`}>
        <header className={s.head}>
          <p className="eyebrow">адвент-календарь · декабрь</p>
          <h2 id="advent-title" className="h2">
            Ключик на каждый день
          </h2>
          <p className={s.lead}>
            Заходите каждый день и открывайте одно окошко: за ним подарок — скидка, шарм, тиснение или открытка от руки. Промокод
            впишется в письмо-заказ сам.
          </p>
          <p className={`hand ${s.rule}`}>
            {!ready
              ? " "
              : ph === "before"
                ? `первое окошко откроется ${dayLabel(1)}`
                : ph === "after"
                  ? "календарь закрылся — до следующей зимы ♡"
                  : todayGiftOpened
                    ? "сегодняшнее уже открыто — до завтра ♡"
                    : `сегодня ${dayLabel(today)} — возьмите ключ и откройте окошко № ${String(today).padStart(2, "0")}`}
          </p>

          {/* ключ висит на крючке и чуть покачивается */}
          <div className={s.hook} aria-hidden>
            <span className={s.hookNail} />
            <span className={s.ribbon} />
            <span ref={keyRef} className={`mask ${s.key}`} style={{ ["--m" as string]: "url(/brand/key.svg)" }} />
          </div>
        </header>

        <div className={s.cabinet}>
          <span className={`mask ${s.crest}`} style={{ ["--m" as string]: "url(/brand/key-head.svg)" }} aria-hidden />
          <div ref={gridRef} className={s.grid}>
            {cells.map((d) => {
              const st = stateOf(d);
              const g = GIFTS.find((x) => x.day === d);
              return (
                <button
                  key={d}
                  className={s.drawer}
                  data-state={st}
                  data-busy={busy === d ? "1" : undefined}
                  onClick={(e) => onDrawer(d, e)}
                  onAnimationEnd={(e) => {
                    if (e.animationName.includes("glow") && !e.animationName.includes("slot")) return;
                    delete e.currentTarget.dataset.shake;
                    delete e.currentTarget.dataset.click;
                    if (e.animationName.includes("slotLight")) delete e.currentTarget.dataset.glow;
                  }}
                  aria-label={`${dayLabel(d)}: ${st === "opened" ? `открыто — ${g?.title}` : st === "today" ? "открыть сегодняшнее окошко" : st === "missed" ? "день прошёл" : "ещё закрыто"}`}
                >
                  <span className={s.slot} aria-hidden />
                  <span className={s.front}>
                    <span className={s.num}>{String(d).padStart(2, "0")}</span>
                    <span className={s.hole} data-hole aria-hidden />
                    {st === "missed" && <span className={`hand ${s.miss}`}>прошёл</span>}
                  </span>
                  {st === "opened" && g && (
                    <span className={s.peek} aria-hidden>
                      <span className="mask" style={{ ["--m" as string]: `url(${ART[g.art]})` }} />
                    </span>
                  )}
                  {st === "today" && <span className={`mask ${s.bug}`} style={{ ["--m" as string]: "url(/brand/ladybug.svg)" }} aria-hidden />}
                </button>
              );
            })}
            {/* 32-я ячейка — табличка мастерской */}
            <span className={s.plate} aria-hidden>
              <span className="mask" style={{ ["--m" as string]: "url(/brand/ladybug.svg)" }} />
              <small>zametki</small>
            </span>
          </div>
        </div>
        <p className={`hand ${s.toast}`} data-on={toast ? "1" : "0"} role="status" key={toast?.n ?? 0}>
          {toast?.text ?? ""}
        </p>
      </div>

      {/* билетик — в body, поверх шапки (у секции свой слой) */}
      {ticket && createPortal(<TicketModal t={ticket} onClose={() => setTicket(null)} />, document.body)}
    </section>
  );
}

/* ───────── билетик-подарок ───────── */

function TicketModal({ t, onClose }: { t: Ticket; onClose: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);
  const { gift } = t;

  useEffect(() => {
    try {
      setApplied(localStorage.getItem(PROMO_KEY) === gift.code);
    } catch {}
  }, [gift.code]);

  // F: билетик поднимается из щели рубашкой вверх, летит к центру и переворачивается лицом
  useLayoutEffect(() => {
    const el = card.current!;
    back.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: "both" });
    if (!t.from || prefersReducedMotion()) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    } else {
      const to = el.getBoundingClientRect();
      const f = t.from;
      const sc = (f.width * 0.8) / to.width;
      const dx = f.left + f.width / 2 - (to.left + to.width / 2);
      const dy = f.top + f.height * 0.3 - (to.top + to.height / 2);
      const P = "perspective(1200px)";
      el.animate(
        [
          { transform: `${P} translate(${dx}px, ${dy + f.height * 0.4}px) scale(${sc}) rotateY(180deg)`, opacity: 0 },
          { transform: `${P} translate(${dx}px, ${dy - f.height * 0.9}px) scale(${sc * 1.15}) rotateY(180deg) rotate(-3deg)`, opacity: 1, offset: 0.22, easing: "cubic-bezier(.3,0,.3,1)" },
          { transform: `${P} translate(${dx * 0.35}px, ${dy * 0.35 - 40}px) scale(${0.55 + sc * 0.3}) rotateY(90deg) rotate(4deg)`, offset: 0.62, easing: "cubic-bezier(.2,0,.2,1)" },
          { transform: `${P} translate(0, -8px) scale(1.03) rotateY(-8deg) rotate(-1deg)`, offset: 0.86 },
          { transform: `${P} translate(0px, 0px) scale(1) rotateY(0deg) rotate(0deg)` },
        ],
        { duration: 1250, fill: "both" },
      );
      // смена рубашки на лицо ровно в момент, когда билет стоит ребром
      const face = el.querySelector<HTMLElement>(`.${s.ticket}`);
      const backFace = el.querySelector<HTMLElement>(`.${s.back}`);
      const sw = { duration: 1250, fill: "both" as const };
      face?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.619 }, { opacity: 1, offset: 0.62 }, { opacity: 1 }], sw);
      backFace?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.619 }, { opacity: 0, offset: 0.62 }, { opacity: 0 }], sw);
    }
    closeBtn.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    const el = card.current;
    if (!el || prefersReducedMotion()) return onClose();
    back.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: "forwards" });
    el.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(30px) rotate(-3deg) scale(.96)", opacity: 0 }], {
      duration: 320,
      easing: "cubic-bezier(.5,0,.75,0)",
      fill: "forwards",
    }).finished.then(onClose);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(gift.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  const apply = () => {
    try {
      localStorage.setItem(PROMO_KEY, gift.code);
    } catch {}
    setApplied(true);
  };

  const n = String(gift.day).padStart(2, "0");
  return (
    <div className={s.modal} role="dialog" aria-modal="true" aria-labelledby="advent-gift">
      <div ref={back} className={s.backdrop} onClick={close} />
      <div ref={card} className={s.flip}>
        <div className={s.back} aria-hidden>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/key-head.svg)" }} />
        </div>
        <div className={s.ticket}>
        <div className={s.tHead}>
          <span>{dayLabel(gift.day)}</span>
          <span>№ {n}</span>
        </div>
        <span className={`mask ${s.tArt}`} style={{ ["--m" as string]: `url(${ART[gift.art]})` }} aria-hidden />
        <h3 id="advent-gift" className={s.tTitle}>
          {gift.title}
        </h3>
        <p className={`hand ${s.tNote}`}>{gift.note}</p>
        <button className={s.code} onClick={copy} aria-label={`Скопировать промокод ${gift.code}`}>
          <span>{gift.code}</span>
          <small>{copied ? "скопировано ✓" : "нажмите, чтобы скопировать"}</small>
        </button>
        <div className={s.tActions}>
          <button className="btn btn--burgundy" onClick={apply} disabled={applied}>
            {applied ? "Ключик в письме ✓" : "Вписать в заказ"}
          </button>
          <button ref={closeBtn} className={s.tClose} onClick={close}>
            закрыть
          </button>
        </div>
        <p className={s.tSmall}>
          действует до {validUntilLabel()} · один промокод на заказ
          {gift.kind === "gift" ? " · подарок положим в коробку" : ""}
        </p>
        </div>
      </div>
    </div>
  );
}
