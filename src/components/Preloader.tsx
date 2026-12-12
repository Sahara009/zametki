"use client";

import { useEffect, useRef, useState } from "react";
import BugSprite from "./bug/BugSprite";
import { createForest, type Forest } from "./preloader/forest";
import s from "./Preloader.module.css";

/**
 * Прелоадер v3 — «запись становится историей»:
 * A «Страница»: страница блокнота в тёплом свете, камера низко и наискосок. Коровка идёт по строке
 *   и оставляет за собой рукописный след «у всего своя история», в конце ставит точку.
 *   Камера ведёт её с упреждением, на переднем плане в расфокусе проплывает шнурок блокнота.
 * B «Створки»: камера поднимается над коровкой (вид сверху), надкрылья раскрываются, а под ними
 *   в бумаге проступает дыра — в ней уже лес. Камера ныряет между створками.
 * C «Чаща»: полёт с волнами скорости, крен на поворотах, смаз и расфокус ближнего плана (forest.ts).
 * D «Поляна»: длинное торможение; последний кадр совпадает с hero.
 * Один раз за сессию; кнопка «пропустить».
 *
 * Плавность (особенно на телефонах):
 *  - старт не сразу: первые ~0.3–0.9 с, пока страница под прелоадером оживает (гидрация, шрифты, картинки),
 *    кадр стоит спокойно, и только потом коровка идёт — тяжёлая работа браузера не попадает в движение;
 *  - «виртуальные часы»: время анимации идёт шагами не больше 34 мс, поэтому если браузер где-то
 *    споткнулся, движение просто чуть замедлится, а не прыгнет рывком;
 *  - лес (тяжёлая подготовка атласа) собирается до старта, если картинки успели загрузиться,
 *    иначе — в паузе, когда коровка дошла и оглядывается, а не посреди ходьбы.
 */

const WALK_MS = 2100;
const DIVE_MS = 1000;
const FLY_MS = 3000;
const MAX_WAIT_MS = 4200;
const WARMUP_MAX_MS = 900; // дольше стоп-кадр не держим
const MAX_STEP_MS = 34; // шаг «виртуальных часов»

const ease = {
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  in: (t: number) => t * t * t,
  smooth: (t: number) => t * t * (3 - 2 * t),
};
const svgOf = (el: HTMLElement | null) => (el?.querySelector("svg") ?? document.createElement("i")) as unknown as HTMLElement;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// раскладка страницы (в «бумажных» пикселях); камера двигает всю страницу целиком
// лист намного больше кадра — края не видны, камера всегда «внутри» страницы
const PAGE_W = 3400;
const PAGE_H = 4400;
const LINE_Y = 2700; // строка, по которой идёт коровка
const TEXT_X = 1400; // начало фразы
const START_X = 1060; // коровка выходит из-за края кадра

function loadImg(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.decoding = "async";
    // декодируем заранее, чтобы первый кадр полёта не «споткнулся» о распаковку картинки
    i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => res(i));
    i.onerror = () => res(null);
    i.src = src;
  });
}

export default function Preloader() {
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const bug = useRef<HTMLDivElement>(null);
  const bugSvg = useRef<HTMLDivElement>(null);
  const cord = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    const html = document.documentElement;
    if (html.dataset.opened) {
      setGone(true);
      return;
    }
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const small = W() < 700;
    const glade = loadImg(small ? "/images/forest-bg-sm.webp" : "/images/forest-bg.webp");
    const gladeFg = loadImg("/images/forest-fg.webp");
    // нарисованные элементы леса — один атлас; на больших экранах вдвое детальнее
    const atlas = loadImg(small ? "/images/forest/atlas.webp" : "/images/forest/atlas@2x.webp").then(
      (a) => a ?? loadImg("/images/forest/atlas.webp"),
    );

    // ширина фразы — когда подгрузится рукописный шрифт, она станет точной
    let textW = 640;
    const measure = () => {
      const w = ink.current?.scrollWidth;
      if (w) textW = w;
    };
    measure();
    const endX = () => TEXT_X + textW + 50; // точка после фразы — здесь коровка останавливается

    let ready = false;
    let started = false;
    let forest: Forest | null = null;
    let assets: [HTMLImageElement | null, HTMLImageElement | null, HTMLImageElement | null] | null = null;
    const build = () => {
      if (forest || !assets || !cv.current) return;
      forest = createForest(cv.current, assets[0], assets[1], assets[2]);
      ready = true;
    };
    // картинки грузятся сразу; лес собираем до старта (если успели) или в паузе после ходьбы
    Promise.all([glade, gladeFg, atlas, document.fonts?.ready ?? Promise.resolve()]).then(([g, gf, at]) => {
      measure();
      assets = [g, gf, at];
      if (!started) build();
    });

    // разогрев: ждём, пока страница под прелоадером успокоится, но не дольше WARMUP_MAX_MS
    const idle = () =>
      new Promise<void>((res) => {
        const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        if (ric) ric(() => res(), { timeout: 500 });
        else setTimeout(res, 250);
      });
    const warm = Promise.all([document.fonts?.ready ?? Promise.resolve(), idle()]).then(() => new Promise((r) => setTimeout(r, 120)));
    Promise.race([warm, new Promise((r) => setTimeout(r, WARMUP_MAX_MS))]).then(() => {
      measure();
      started = true;
    });

    let raf = 0;
    let finished = false;
    let vt = 0; // виртуальное время анимации
    let lastNow = 0;
    let tArrive = 0;
    let tDive = 0;
    let lookRot = 0;
    // камера: сглаженная точка взгляда (с упреждением по ходу коровки)
    let camX = START_X + 260;
    let camY = LINE_Y - 30;
    let lastT = 0;
    const el = root.current!;

    const finish = (fast = false) => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      (window as unknown as { __zjOpened?: boolean }).__zjOpened = true;
      window.dispatchEvent(new CustomEvent("zj:opened"));
      delete html.dataset.loading;
      try {
        sessionStorage.setItem("zj-opened", "1");
      } catch {}
      el.dataset.phase = "done";
      el.style.transitionDuration = fast ? "0.45s" : "";
      setTimeout(() => setGone(true), fast ? 500 : 1300);
    };
    skipRef.current = () => finish(true);

    // базовый масштаб: фраза целиком помещается в кадр к моменту точки
    const baseScale = (w: number, h: number) => Math.min(1.7, Math.max(0.55, Math.min((w * 0.74) / (textW + 200), h / 520)));

    // камера над страницей: наклон (rotateX), крен, масштаб и точка, которая стоит в центре кадра
    const setCamera = (w: number, h: number, x: number, y: number, sc: number, tilt: number, roll: number) => {
      page.current!.style.transform = `translate3d(${w / 2}px, ${h / 2}px, 0) rotateX(${tilt}deg) rotateZ(${roll}deg) scale(${sc}) translate3d(${-x}px, ${-y}px, 0)`;
    };

    const frame = async (now: number) => {
      // виртуальные часы: стоят, пока идёт разогрев, и не прыгают дальше MAX_STEP_MS за кадр
      const real = lastNow ? now - lastNow : 16;
      lastNow = now;
      if (started) vt += Math.min(MAX_STEP_MS, real);
      const t = vt;
      const dt = started ? Math.max(1, Math.min(50, t - lastT || 16)) : 0;
      lastT = t;
      const w = W();
      const h = H();
      const bs = baseScale(w, h);

      // ── A: коровка пишет ──
      const k = clamp01(t / WALK_MS);
      // выходит уже на ходу (ненулевая скорость), к точке мягко тормозит
      const kk = 1 - Math.pow(1 - k, 2.2);
      const ex = endX();
      const bx = mix(START_X, ex, kk);
      const speed = k < 1 ? 2.2 * Math.pow(1 - k, 1.2) : 0;
      // строка «живая»: коровка чуть виляет, а корпус поворачивается вслед за вилянием
      const wob = Math.sin(t / 210) * 5 * Math.min(1, speed);
      const by = LINE_Y + wob;
      const heading = 90 + Math.cos(t / 210) * 9 * Math.min(1, speed);

      if (!tDive) {
        // перо идёт чуть позади головы: след чернил открывается за коровкой
        const rev = Math.max(0, bx - TEXT_X - 40);
        ink.current!.style.clipPath = `inset(-40% ${Math.max(0, textW - rev)}px -40% -10px)`;
        dot.current!.dataset.on = k >= 0.995 ? "1" : "0";

        // идёт вправо; дойдя — разворачивается к камере и оглядывается
        if (k >= 1 && !tArrive) tArrive = t;
        if (tArrive) {
          const w8 = (t - tArrive) / 1000;
          lookRot = Math.sin(w8 * 2.4) * 16 * Math.min(1, w8 * 2);
        }
        const rot = tArrive ? 90 * (1 - ease.smooth(clamp01((t - tArrive) / 500))) + lookRot : heading;
        bug.current!.style.transform = `translate3d(${bx}px, ${by}px, 0) rotate(${rot}deg)`;
        svgOf(bugSvg.current).dataset.walk = speed > 0.08 ? "1" : "0";
        bugSvg.current!.style.setProperty("--gait", `${0.14 + (1 - Math.min(1, speed)) * 0.22}s`);

        // камера ведёт с упреждением и пружинит, а не прилипает к герою
        const lead = 210 * Math.min(1, speed);
        const a = 1 - Math.exp(-dt / 260);
        camX += (bx + lead - camX) * a;
        camY += (LINE_Y - 30 - camY) * a;
        // наклон и крен медленно выпрямляются; камера дышит и чуть подъезжает
        const p = ease.inOut(k);
        const tilt = mix(52, 40, p) + Math.sin(t / 900) * 0.8;
        const roll = mix(-9, -3, p) + Math.sin(t / 1300) * 0.6;
        const sc = bs * mix(0.92, 1.06, p) * (tArrive ? 1 + Math.min(0.05, ((t - tArrive) / 1000) * 0.03) : 1);
        setCamera(w, h, camX, camY, sc, tilt, roll);
        // шнурок в расфокусе ближе всех к камере, поэтому уезжает быстрее страницы
        cord.current!.style.transform = `translate3d(${-(camX - START_X) * 1.25 * bs}px, ${Math.sin(t / 800) * 6}px, 0)`;
      }

      // ждём загрузку, но не дольше MAX_WAIT_MS
      // коровка дошла и оглядывается — подходящая пауза, чтобы собрать лес, если ещё не собран
      if (tArrive && !forest && assets && t - tArrive > 60) build();

      if (tArrive && !tDive && (ready || t > MAX_WAIT_MS) && t - tArrive > 380) {
        tDive = t;
        if (!forest) {
          const [g, gf, at] = await Promise.all([glade, gladeFg, atlas]);
          if (!forest && cv.current) forest = createForest(cv.current, g, gf, at);
        }
        forest?.resize(); // холст мог быть скрыт, пока лес собирался
        el.dataset.phase = "dive";
      }

      // ── B: створки и дыра в странице ──
      if (tDive) {
        const q = clamp01((t - tDive) / DIVE_MS);
        // сначала камера поднимается над коровкой (вид сверху), потом ныряет
        const rise = ease.inOut(clamp01(q / 0.45));
        const push = ease.in(clamp01((q - 0.2) / 0.8));
        const x = mix(camX, ex, rise);
        const y = mix(camY, LINE_Y, rise);
        const tilt = mix(40, 0, rise);
        const roll = mix(-3, 0, rise);
        const sc = bs * 1.06 * (1 + 0.25 * rise) * (1 + 26 * push);
        setCamera(w, h, x, y, sc, tilt, roll);
        bug.current!.style.transform = `translate3d(${ex}px, ${LINE_Y}px, 0) rotate(${lookRot * (1 - rise)}deg)`;
        const open = 2.7 * ease.inOut(clamp01((q - 0.12) / 0.75));
        bugSvg.current!.style.setProperty("--open", String(open));
        svgOf(bugSvg.current).dataset.walk = "0";
        // в бумаге под коровкой проступает дыра, а в ней уже лес: настоящий проём, а не наплыв
        const R = 66 * ease.out(clamp01((q - 0.18) / 0.5)) + 900 * ease.in(clamp01((q - 0.5) / 0.5));
        const m = `radial-gradient(circle at ${ex}px ${LINE_Y + 6}px, transparent ${R}px, #000 ${R + 16 + R * 0.08}px)`;
        paper.current!.style.webkitMaskImage = m;
        paper.current!.style.maskImage = m;
        bug.current!.style.opacity = String(1 - clamp01((q - 0.84) / 0.16));
        cord.current!.style.opacity = String(1 - clamp01(q / 0.35));
        stage.current!.style.opacity = String(1 - clamp01((q - 0.9) / 0.1));

        // ── C/D: лес и поляна ──
        const pf = clamp01((t - tDive - DIVE_MS * 0.55) / FLY_MS);
        forest?.render(pf, t);
        if (pf >= 1) {
          finish();
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    };

    const onResize = () => forest?.resize();
    window.addEventListener("resize", onResize);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  if (gone) return null;

  return (
    <div id="zj-preloader" ref={root} className={s.root} data-phase="crawl" aria-label="Загрузка" role="status">
      <canvas ref={cv} className={s.forest} aria-hidden />
      <div ref={stage} className={s.stage} aria-hidden>
        <div ref={page} className={s.page} style={{ width: PAGE_W, height: PAGE_H, ["--rule-y" as string]: `${(LINE_Y + 30 - 91) % 93}px` }}>
          <div ref={paper} className={s.paper}>
            <div className={s.lamp} />
            <p className={s.line} style={{ left: TEXT_X, top: LINE_Y }}>
              <span ref={ink} className={s.ink}>
                у всего своя история
              </span>
              <span ref={dot} className={s.dot} data-on="0" />
            </p>
          </div>
          <div ref={bug} className={s.bug}>
            <div ref={bugSvg} className={s.bugInner}>
              <BugSprite hollow walk />
            </div>
          </div>
        </div>
        {/* дальний край листа уходит из фокуса */}
        <div className={s.dof} />
        {/* шнурок блокнота у самой камеры — в сильном расфокусе */}
        <div ref={cord} className={s.cord}>
          <svg viewBox="0 0 1600 300" preserveAspectRatio="none">
            <path d="M-40 250 C 260 120, 520 300, 820 190 S 1340 60, 1660 150" />
          </svg>
        </div>
      </div>
      <button className={s.skip} onClick={() => skipRef.current()}>
        пропустить
      </button>
    </div>
  );
}
