"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clamp, damp, onFrame, prefersReducedMotion } from "@/lib/motion";
import s from "./Hero.module.css";

/**
 * Hero: иллюстрация на трёх глубинах — фон, передний куст, пыльца.
 * Параллакс от курсора и скролла; на телефонах — от наклона телефона (гироскоп):
 * слои сдвигаются на разную глубину, и картинка ощущается объёмной.
 * Цикл крутится только пока hero на экране.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const fg = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  // появление текста — после открытия «блокнота»
  useEffect(() => {
    const go = () => setReady(true);
    if (!document.documentElement.dataset.loading || (window as unknown as { __zjOpened?: boolean }).__zjOpened) {
      const t = setTimeout(go, 60);
      return () => clearTimeout(t);
    }
    window.addEventListener("zj:opened", go, { once: true });
    return () => window.removeEventListener("zj:opened", go);
  }, []);

  useEffect(() => {
    const el = root.current!;
    if (prefersReducedMotion()) return;
    const coarse = matchMedia("(pointer: coarse)").matches;

    const target = { x: 0, y: 0 };
    // на телефоне слои двигаются сильнее (это и есть «3D»), поэтому и увеличены сильнее —
    // чтобы при наклоне не показались края картинки
    const A = coarse ? { bg: 16, fg: 34, by: 12, fy: 22, sb: 1.13, sf: 1.17 } : { bg: 10, fg: 26, by: 6, fy: 12, sb: 1.08, sf: 1.08 };
    const cur = { x: 0, y: 0, s: 0, sb: 1.08, sf: 1.08 };
    // до конца прелоадера масштаб = 1.08 (последний кадр леса совпадает с hero),
    // потом на телефоне очень медленно и незаметно доезжаем до запаса под наклон
    let opened = !document.documentElement.dataset.loading || !!(window as unknown as { __zjOpened?: boolean }).__zjOpened;
    // запас под наклон добираем только после того, как прелоадер растворится — иначе на стыке «двоится»
    const onOpened = () => void setTimeout(() => (opened = true), 1400);
    window.addEventListener("zj:opened", onOpened, { once: true });
    let visible = true;
    let stop: (() => void) | null = null;

    // ── пыльца ──
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    const N = coarse ? 14 : 26;
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const sc = sprite.getContext("2d")!;
    const g = sc.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(250,245,190,0.95)");
    g.addColorStop(0.35, "rgba(240,220,120,0.35)");
    g.addColorStop(1, "rgba(240,220,120,0)");
    sc.fillStyle = g;
    sc.fillRect(0, 0, 32, 32);
    const motes = Array.from({ length: N }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.3 + Math.random() * 0.7,
      p: Math.random() * Math.PI * 2,
    }));
    const resize = () => {
      W = el.clientWidth;
      H = el.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const frame = (dt: number, t: number) => {
      cur.x = damp(cur.x, target.x, 3.2, dt);
      cur.y = damp(cur.y, target.y, 3.2, dt);
      const sy = clamp(window.scrollY / Math.max(1, H), 0, 1);
      cur.s = damp(cur.s, sy, 10, dt);
      cur.sb = damp(cur.sb, opened ? A.sb : 1.08, 0.7, dt);
      cur.sf = damp(cur.sf, opened ? A.sf : 1.08, 0.7, dt);

      bg.current!.style.transform = `translate3d(${cur.x * -A.bg}px, ${cur.y * -A.by + cur.s * H * 0.2}px, 0) scale(${cur.sb})`;
      fg.current!.style.transform = `translate3d(${cur.x * -A.fg}px, ${cur.y * -A.fy + cur.s * H * 0.1}px, 0) scale(${cur.sf + cur.s * 0.1})`;
      copy.current!.style.transform = `translate3d(${cur.x * 6}px, ${cur.y * 4 + cur.s * H * 0.35}px, 0)`;
      copy.current!.style.opacity = String(1 - cur.s * 1.6);

      ctx.clearRect(0, 0, W, H);
      for (const m of motes) {
        m.y -= dt * 0.012 * m.z;
        m.x += Math.sin(t / 2400 + m.p) * dt * 0.006;
        if (m.y < -0.05) {
          m.y = 1.05;
          m.x = Math.random();
        }
        const px = m.x * W - cur.x * 40 * m.z;
        const py = m.y * H - cur.y * 20 * m.z - cur.s * H * 0.3 * m.z;
        const r = 3 + m.z * 7;
        ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t / 900 + m.p));
        ctx.drawImage(sprite, px - r, py - r, r * 2, r * 2);
      }
    };

    const start = () => {
      if (!stop && visible) stop = onFrame(frame);
    };
    const halt = () => {
      stop?.();
      stop = null;
    };

    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    // ── гироскоп: наклон телефона → параллакс ──
    // первое показание — «ноль»; ноль медленно подтягивается к тому, как телефон держат сейчас,
    // поэтому эффект работает и лёжа, и сидя, и картинка сама возвращается в центр
    let base: { g: number; b: number } | null = null;
    let lastT = 0;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const ang = (screen.orientation?.angle ?? 0) % 360;
      // в альбомной ориентации оси меняются местами
      let g = e.gamma;
      let b = e.beta;
      if (ang === 90) [g, b] = [b, -g];
      else if (ang === 270 || ang === -90) [g, b] = [-b, g];
      const now = performance.now();
      if (!base) base = { g, b };
      // ~4 с на «перецентровку»; при редких событиях не прыгаем сразу в ноль
      const k = Math.min(0.05, (now - lastT) / 4000);
      lastT = now;
      base.g += (g - base.g) * k;
      base.b += (b - base.b) * k;
      target.x = clamp((g - base.g) / 18, -1, 1);
      target.y = clamp((b - base.b) / 18, -1, 1);
    };
    let tiltOn = false;
    const enableTilt = () => {
      if (tiltOn) return;
      tiltOn = true;
      lastT = performance.now();
      window.addEventListener("deviceorientation", onTilt);
    };
    type IOSOrientation = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };
    const DOE = (typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : undefined) as IOSOrientation | undefined;
    // iPhone спрашивает разрешение на датчики — только по касанию, поэтому просим на первом тапе
    const askIOS = () => {
      DOE?.requestPermission?.()
        .then((r) => r === "granted" && enableTilt())
        .catch(() => {});
    };
    if (coarse && DOE) {
      // Android отдаёт события сразу; iPhone — только после разрешения
      enableTilt();
      if (typeof DOE.requestPermission === "function") window.addEventListener("touchend", askIOS, { once: true });
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else halt();
    });
    io.observe(el);
    if (!coarse) window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize);
    start();
    return () => {
      halt();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("zj:opened", onOpened);
      window.removeEventListener("touchend", askIOS);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <section ref={root} className={s.hero} data-ready={ready ? "1" : "0"}>
      <div ref={bg} className={s.bg}>
        <picture>
          <source media="(max-width: 700px)" srcSet="/images/forest-bg-sm.webp" />
          <img src="/images/forest-bg.webp" alt="" fetchPriority="high" decoding="async" />
        </picture>
      </div>
      <canvas ref={canvas} className={s.motes} aria-hidden />
      <div ref={fg} className={s.fg} aria-hidden>
        <img src="/images/forest-fg.webp" alt="" decoding="async" />
      </div>
      <div className={s.vignette} aria-hidden />

      <div ref={copy} className={s.copy}>
        <h1 className={s.title}>
          <span className="visually-hidden">zametki.journal — кожаные блокноты ручной работы</span>
          <span className={`mask ${s.word}`} style={{ ["--m" as string]: "url(/brand/wordmark.svg)" }} aria-hidden />
          <span className={s.nib} aria-hidden />
        </h1>
        <p className={`${s.sub} serif caps`}>
          Handmade leather goods
          <br />
          personal journals &amp; accessories
        </p>
        <div className={s.ctas}>
          <Link href="/constructor" className="btn">
            Собрать свой блокнот
          </Link>
          <Link href="/catalog" className="btn btn--ghost">
            Смотреть модели
          </Link>
        </div>
      </div>

    </section>
  );
}
