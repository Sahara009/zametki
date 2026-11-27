"use client";

import { useEffect, useRef } from "react";
import { damp, onFrame } from "@/lib/motion";
import BugSprite from "../bug/BugSprite";
import s from "./Cursor.module.css";

const INTERACTIVE = 'a, button, [role="button"], [role="tab"], label, select, summary, [data-cursor="open"]';
const TEXT = 'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';

/**
 * Вариант A: курсор — сама коровка. Носик — точка клика; поворачивается по ходу движения,
 * над кнопками и ссылками приоткрывает надкрылья, при нажатии «приседает».
 */
export default function CursorBug() {
  const el = useRef<HTMLDivElement>(null);
  const svg = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    const st = { x: -100, y: -100, px: -100, py: -100, a: 0, open: 0, tOpen: 0, press: 1, tPress: 1, speed: 0, shown: false };
    let stop: (() => void) | null = null;
    let idle = 0;

    const frame = (dt: number) => {
      const vx = (st.x - st.px) / Math.max(dt, 0.001);
      const vy = (st.y - st.py) / Math.max(dt, 0.001);
      st.px = st.x;
      st.py = st.y;
      const sp = Math.hypot(vx, vy);
      st.speed = damp(st.speed, sp, 8, dt);
      if (sp > 60) {
        // кратчайший поворот к направлению движения
        const target = (Math.atan2(vy, vx) * 180) / Math.PI + 90;
        let d = ((target - st.a + 540) % 360) - 180;
        st.a += d * (1 - Math.exp(-10 * dt));
        idle = 0;
      } else idle += dt;
      st.open = damp(st.open, st.tOpen, 14, dt);
      st.press = damp(st.press, st.tPress, 20, dt);
      el.current!.style.transform = `translate3d(${st.x}px, ${st.y}px, 0) rotate(${st.a.toFixed(1)}deg) scale(${st.press.toFixed(3)})`;
      const node = svg.current!.firstElementChild as SVGElement | null;
      if (node) {
        node.style.setProperty("--open", st.open.toFixed(3));
        node.dataset.walk = st.speed > 120 ? "1" : "0";
        node.style.setProperty("--gait", `${Math.max(0.08, 0.3 - st.speed / 4000)}s`);
      }
      if (idle > 1.5 && Math.abs(st.open - st.tOpen) < 0.01 && Math.abs(st.press - st.tPress) < 0.01) {
        stop?.();
        stop = null;
      }
    };
    const wake = () => {
      if (!stop) stop = onFrame(frame);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      st.x = e.clientX;
      st.y = e.clientY;
      if (!st.shown) {
        st.px = st.x;
        st.py = st.y;
        st.shown = true;
        el.current!.dataset.on = "1";
      }
      const t = e.target as Element | null;
      const overText = !!t?.closest?.(TEXT);
      el.current!.dataset.hide = overText ? "1" : "0";
      st.tOpen = !overText && t?.closest?.(INTERACTIVE) ? 0.6 : 0;
      wake();
    };
    const down = () => {
      st.tPress = 0.86;
      wake();
    };
    const up = () => {
      st.tPress = 1;
      wake();
    };
    const leave = () => {
      el.current!.dataset.on = "0";
      st.shown = false;
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      stop?.();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={el} className={s.bugCursor} data-on="0" aria-hidden>
      <div ref={svg} className={s.bugCursorInner}>
        <BugSprite />
      </div>
    </div>
  );
}
