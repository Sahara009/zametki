"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, damp, onFrame } from "@/lib/motion";
import BugSprite from "../bug/BugSprite";
import Chat from "./Chat";
import s from "./Cursor.module.css";

/**
 * Вариант B: обычный курсор, а за ним по пятам ходит коровка.
 * Её можно взять и перенести; по клику — реплики и чат с автором.
 */
const LINES = ["Не можешь определиться?", "Мы подскажем!"];

export default function CursorCompanion() {
  const el = useRef<HTMLDivElement>(null);
  const svg = useRef<HTMLDivElement>(null);
  const [say, setSay] = useState<string | null>(null);
  const [flip, setFlip] = useState(false);
  const [chat, setChat] = useState(false);
  const api = useRef({ grabbed: false, rest: 0 });

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) {
      // на тач-экранах коровка просто сидит в углу и открывает чат по тапу
      el.current!.dataset.static = "1";
      return;
    }
    const st = { x: window.innerWidth - 90, y: window.innerHeight - 90, a: 0, tx: 0, ty: 0, speed: 0, lift: 1 };
    st.tx = st.x;
    st.ty = st.y;
    const ptr = { x: st.x, y: st.y };
    let stop: (() => void) | null = null;

    const frame = (dt: number) => {
      const A = api.current;
      if (A.rest > 0) A.rest -= dt;
      let vx = 0;
      let vy = 0;
      if (A.grabbed) {
        vx = (ptr.x - st.x) / Math.max(dt, 0.001);
        vy = (ptr.y - st.y) / Math.max(dt, 0.001);
        st.x = ptr.x;
        st.y = ptr.y;
      } else if (A.rest <= 0) {
        // цель — чуть позади курсора; идёт с ограниченной скоростью и плавно поворачивает
        const dx = st.tx - st.x;
        const dy = st.ty - st.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          const want = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          const turn = ((want - st.a + 540) % 360) - 180;
          st.a += turn * (1 - Math.exp(-7 * dt));
          const heading = ((st.a - 90) * Math.PI) / 180;
          const v = clamp(d * 3.2, 40, 560);
          vx = Math.cos(heading) * v;
          vy = Math.sin(heading) * v;
          st.x += vx * dt;
          st.y += vy * dt;
        }
      }
      st.speed = damp(st.speed, Math.hypot(vx, vy), 8, dt);
      st.lift = damp(st.lift, A.grabbed ? 1.18 : 1, 14, dt);
      el.current!.style.transform = `translate3d(${st.x.toFixed(1)}px, ${st.y.toFixed(1)}px, 0)`;
      svg.current!.style.transform = `rotate(${st.a.toFixed(1)}deg) scale(${st.lift.toFixed(3)})`;
      const node = svg.current!.firstElementChild as SVGElement | null;
      if (node) {
        node.dataset.walk = st.speed > 25 || A.grabbed ? "1" : "0";
        node.style.setProperty("--gait", A.grabbed ? "0.09s" : `${Math.max(0.1, 0.32 - st.speed / 2200)}s`);
      }
      el.current!.dataset.lift = A.grabbed ? "1" : "0";
    };
    stop = onFrame(frame);

    const move = (e: PointerEvent) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      if (!api.current.grabbed) {
        st.tx = e.clientX + 34;
        st.ty = e.clientY + 42;
      }
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      stop?.();
      window.removeEventListener("pointermove", move);
    };
  }, []);

  // реплики → чат
  useEffect(() => {
    if (say === null) return;
    const i = LINES.indexOf(say);
    const t = setTimeout(() => {
      if (i < LINES.length - 1) setSay(LINES[i + 1]);
      else {
        setSay(null);
        setChat(true);
      }
    }, i === 0 ? 1700 : 1100);
    return () => clearTimeout(t);
  }, [say]);

  const onDown = (e: React.PointerEvent) => {
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const mv = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 5) {
        moved = true;
        api.current.grabbed = true;
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      if (moved) {
        api.current.grabbed = false;
        api.current.rest = 1.4; // посидит на новом месте и снова пойдёт за курсором
      } else if (!chat && say === null) {
        setFlip((el.current?.getBoundingClientRect().left ?? 0) > window.innerWidth - 260);
        setSay(LINES[0]);
      }
      else if (chat) setChat(false);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
  };

  return (
    <>
      <div ref={el} className={s.companion} data-hide-loading>
        {say && (
          <p key={say} className={`hand ${s.bubble}`} data-flip={flip ? "1" : "0"} role="status">
            {say}
          </p>
        )}
        <div
          ref={svg}
          className={s.companionBug}
          onPointerDown={onDown}
          role="button"
          tabIndex={0}
          aria-label="Коровка-помощник: открыть чат с автором"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setChat((c) => !c);
            }
          }}
        >
          <BugSprite />
        </div>
      </div>
      {chat && <Chat onClose={() => setChat(false)} />}
    </>
  );
}
