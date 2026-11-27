"use client";

import { useEffect, useRef, useState } from "react";
import type { NotebookConfig } from "@/lib/data";
import { damp, onFrame, prefersReducedMotion } from "@/lib/motion";
import Notebook from "./Notebook";
import CharmRig from "../charms/CharmRig";
import s from "./NotebookStage.module.css";

interface Props {
  config: NotebookConfig;
  className?: string;
  /** блокнот можно потянуть/потрясти — шармы ответят инерцией */
  shake?: boolean;
  /** наклон за курсором */
  tilt?: boolean;
  breeze?: boolean;
  charmScale?: number;
}

export default function NotebookStage({ config, className, shake = false, tilt = true, breeze = true, charmScale }: Props) {
  const ring = useRef<HTMLSpanElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(charmScale ?? 1);
  const letter = (config.initials || "z").slice(0, 1);

  // масштаб шармов от размера блокнота
  useEffect(() => {
    if (charmScale) return setScale(charmScale);
    const el = wrap.current!;
    const ro = new ResizeObserver(() => setScale(Math.max(0.7, Math.min(1.9, el.clientWidth / 200))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [charmScale]);

  // перетаскивание/наклон: пружина на transform блокнота
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = wrap.current!;
    const st = { x: 0, y: 0, r: 0, tx: 0, ty: 0, tr: 0, vx: 0, lastX: 0, drag: false, ox: 0, oy: 0 };
    let stop: (() => void) | null = null;

    const frame = (dt: number) => {
      const k = st.drag ? 18 : 7;
      st.x = damp(st.x, st.tx, k, dt);
      st.y = damp(st.y, st.ty, k, dt);
      st.r = damp(st.r, st.tr, 8, dt);
      body.current!.style.transform = `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0) rotate(${st.r.toFixed(2)}deg)`;
      window.dispatchEvent(new Event("zj:charms-wake"));
      if (!st.drag && Math.abs(st.x - st.tx) + Math.abs(st.y - st.ty) + Math.abs(st.r - st.tr) < 0.05) {
        stop?.();
        stop = null;
      }
    };
    const run = () => {
      if (!stop) stop = onFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (st.drag) {
        const dx = e.clientX - st.ox;
        const dy = e.clientY - st.oy;
        const lim = (v: number, m: number) => m * Math.tanh(v / m);
        st.tx = lim(dx, 70);
        st.ty = lim(dy, 50);
        st.tr = Math.max(-14, Math.min(14, (e.clientX - st.lastX) * 0.9));
        st.lastX = e.clientX;
      } else if (tilt) {
        const nx = (e.clientX - (r.left + r.width / 2)) / r.width;
        st.tr = Math.max(-4, Math.min(4, nx * 5));
      }
      run();
    };
    const onLeave = () => {
      if (st.drag) return;
      st.tr = 0;
      run();
    };
    const onDown = (e: PointerEvent) => {
      if (!shake || (e.target as Element).closest("[data-charm]")) return;
      st.drag = true;
      st.ox = e.clientX;
      st.oy = e.clientY;
      st.lastX = e.clientX;
      el.setPointerCapture(e.pointerId);
      el.dataset.drag = "1";
      run();
    };
    const onUp = () => {
      if (!st.drag) return;
      st.drag = false;
      st.tx = st.ty = st.tr = 0;
      delete el.dataset.drag;
      run();
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      stop?.();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [shake, tilt]);

  return (
    <div ref={wrap} className={`${s.stage} ${className ?? ""}`} data-shake={shake ? "1" : "0"}>
      <div ref={body} className={s.body}>
        <Notebook config={config} ringRef={ring} showRing={shake} />
      </div>
      <CharmRig charms={config.charms} anchor={ring} letter={letter} scale={scale} breeze={breeze} interactive={shake} />
    </div>
  );
}
