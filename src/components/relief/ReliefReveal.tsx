"use client";

import { useEffect, useRef } from "react";
import { onFrame, prefersReducedMotion } from "@/lib/motion";
import s from "./ReliefReveal.module.css";

/**
 * Рельефный узор, который «проступает» из бумаги там, где проходит курсор или прокрутка,
 * и медленно уходит обратно — как в референсе. Узор — штукатурный дамаск (public/images/relief-height.webp):
 * из фото вынут только рельеф (свет и тени), поэтому он ложится на фон секции любого цвета.
 *
 * Как устроено (Canvas 2D, без библиотек):
 *  - «поле проявления» — маленький холст в 1/6 размера: курсор и скролл рисуют на нём мягкие пятна,
 *    каждый кадр поле чуть гаснет (узор оседает назад);
 *  - основной холст: растягиваем поле (это маска) и через source-in заливаем плиткой рельефа;
 *  - плитка зеркальная 2×2 — бесшовная; при скролле она чуть отстаёт (лежит «глубже» страницы);
 *  - цикл работает, только пока секция на экране и поле не погасло.
 * Кладётся первым ребёнком секции (position: relative); контент секции остаётся сверху.
 */

let tileCache: Promise<HTMLCanvasElement> | null = null;

/** карта высот → RGBA: белые блики и тёмные тени, зеркальная плитка 2×2 */
function loadTile(): Promise<HTMLCanvasElement> {
  if (tileCache) return tileCache;
  tileCache = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const w = img.naturalWidth,
        h = img.naturalHeight;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, w, h);
      const p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const v = (p[i] - 128) / 128; // −1…1
        if (v > 0) {
          p[i] = p[i + 1] = 255;
          p[i + 2] = 250;
          p[i + 3] = Math.min(255, Math.pow(v * 2.1, 0.9) * 225);
        } else {
          p[i] = 40;
          p[i + 1] = 8;
          p[i + 2] = 16;
          p[i + 3] = Math.min(255, Math.pow(-v * 1.35, 0.85) * 215);
        }
      }
      x.putImageData(d, 0, 0);
      const t = document.createElement("canvas");
      t.width = w * 2;
      t.height = h * 2;
      const y = t.getContext("2d")!;
      y.drawImage(c, 0, 0);
      y.setTransform(-1, 0, 0, 1, w * 2, 0);
      y.drawImage(c, 0, 0);
      y.setTransform(1, 0, 0, -1, 0, h * 2);
      y.drawImage(c, 0, 0);
      y.setTransform(-1, 0, 0, -1, w * 2, h * 2);
      y.drawImage(c, 0, 0);
      resolve(t);
    };
    img.onerror = reject;
    img.src = "/images/relief-height.webp";
  });
  return tileCache;
}

export default function ReliefReveal({
  scale = 0.8,
  strength = 1,
  ambient = true,
}: {
  /** размер узора (1 — как на исходном фото) */
  scale?: number;
  /** общая сила проявления */
  strength?: number;
  /** тихое «блуждающее» проявление, когда никто не двигается */
  ambient?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const host = cv.parentElement!;
    const ctx = cv.getContext("2d")!;
    const field = document.createElement("canvas");
    const fx = field.getContext("2d")!;
    const K = 6; // поле в 1/K разрешения
    let W = 0,
      H = 0;
    let pattern: CanvasPattern | null = null;
    let stop: (() => void) | null = null;
    let visible = false;
    let lastSpawn = 0;
    let lastScroll = window.scrollY;
    let wander = Math.random() * 100;
    const pending: { x: number; y: number; r: number; a: number }[] = [];
    let prev: { x: number; y: number } | null = null;

    const still = prefersReducedMotion();

    const resize = () => {
      const r = host.getBoundingClientRect();
      W = Math.min(1800, Math.ceil(r.width));
      H = Math.ceil(r.height);
      cv.width = W;
      cv.height = H;
      field.width = Math.ceil(W / K);
      field.height = Math.ceil(H / K);
      if (still) drawStill();
    };

    const drawStill = () => {
      if (!pattern) return;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, 0.28 * strength);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    };

    const spawn = (x: number, y: number, r: number, a: number) => {
      pending.push({ x, y, r, a: a * strength });
      lastSpawn = performance.now();
      if (visible && !stop && pattern) stop = onFrame(tick);
    };

    const tick = (dt: number, t: number) => {
      if (!pattern) return;
      // поле гаснет: узор «оседает» обратно за ~1.5 с
      fx.globalCompositeOperation = "destination-out";
      fx.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 1.6)})`;
      fx.fillRect(0, 0, field.width, field.height);
      fx.globalCompositeOperation = "source-over";

      if (ambient && visible) {
        wander += dt * 0.22;
        const ax = (0.5 + 0.42 * Math.sin(wander * 1.3) * Math.cos(wander * 0.37)) * W;
        const ay = (0.5 + 0.4 * Math.sin(wander * 0.9 + 1.7)) * H;
        pending.push({ x: ax, y: ay, r: 180, a: 0.05 * dt * 60 * strength });
      }
      for (const b of pending) {
        const g = fx.createRadialGradient(b.x / K, b.y / K, 0, b.x / K, b.y / K, b.r / K);
        g.addColorStop(0, `rgba(255,255,255,${Math.min(1, b.a)})`);
        g.addColorStop(0.55, `rgba(255,255,255,${Math.min(1, b.a) * 0.45})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        fx.fillStyle = g;
        fx.fillRect((b.x - b.r) / K, (b.y - b.r) / K, (b.r * 2) / K, (b.r * 2) / K);
      }
      pending.length = 0;

      // маска → рельеф
      ctx.globalCompositeOperation = "copy";
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(field, 0, 0, W, H);
      ctx.globalCompositeOperation = "source-in";
      // плитка отстаёт от прокрутки — узор лежит «глубже» страницы
      const off = host.getBoundingClientRect().top * 0.18;
      pattern.setTransform(new DOMMatrix([scale, 0, 0, scale, 0, off]));
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";

      // всё погасло и никто не двигается — останавливаем цикл
      if (!ambient && t - lastSpawn > 3000 && stop) {
        stop();
        stop = null;
      }
    };

    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left,
        y = e.clientY - r.top;
      // пятна по пути курсора, чтобы след был непрерывным
      if (prev) {
        const dx = x - prev.x,
          dy = y - prev.y;
        const d = Math.hypot(dx, dy);
        const n = Math.min(8, Math.ceil(d / 40));
        for (let i = 1; i <= n; i++) spawn(prev.x + (dx * i) / n, prev.y + (dy * i) / n, 150, 0.2);
      } else spawn(x, y, 150, 0.2);
      prev = { x, y };
    };
    const onLeave = () => (prev = null);

    const onScroll = () => {
      const dy = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (!visible || !dy) return;
      const r = host.getBoundingClientRect();
      // узор проступает в середине экрана, гуляя по ширине вместе с прокруткой
      const n = Math.min(4, Math.ceil(Math.abs(dy) / 30));
      for (let i = 0; i < n; i++) {
        const sy = window.scrollY + i * 9;
        const x = (0.5 + 0.44 * Math.sin(sy * 0.0042) * Math.cos(sy * 0.0013)) * r.width;
        const y = window.innerHeight * (0.5 + 0.25 * Math.sin(sy * 0.0031)) - r.top;
        spawn(x, y, 200, 0.16);
      }
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && pattern && !stop && !still) stop = onFrame(tick);
      if (!visible && stop) {
        stop();
        stop = null;
      }
    });

    let alive = true;
    const ro = new ResizeObserver(resize);
    resize();
    loadTile().then((tile) => {
      if (!alive) return;
      pattern = ctx.createPattern(tile, "repeat");
      if (still) drawStill();
      else if (visible && !stop) stop = onFrame(tick);
    });
    ro.observe(host);
    io.observe(host);
    if (!still) {
      host.addEventListener("pointermove", onMove, { passive: true });
      host.addEventListener("pointerleave", onLeave);
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    return () => {
      alive = false;
      stop?.();
      io.disconnect();
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, [scale, strength, ambient]);

  return <canvas ref={ref} className={s.relief} aria-hidden />;
}
