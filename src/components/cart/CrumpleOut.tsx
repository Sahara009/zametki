"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PaperCrumpleState } from "../react-bits/PaperCrumple/PaperCrumple";
import s from "./CrumpleOut.module.css";

const PaperCrumple = dynamic(() => import("../react-bits/PaperCrumple/PaperCrumple"), { ssr: false });

/**
 * Удаление из корзины: строка товара превращается в бумажный листок,
 * листок сминается (React Bits PaperCrumple) и комок улетает вниз.
 * Если WebGL недоступен — листок просто складывается и исчезает (CSS).
 */

type Props = {
  rect: { left: number; top: number; width: number; height: number };
  title: string;
  sub: string;
  price: string;
  color: string;
  onDone: () => void;
};

/** листок-«чек» с названием и ценой — текстура для бумаги */
function paintSlip(w: number, h: number, p: Omit<Props, "rect" | "onDone">) {
  const dpr = 2;
  const c = document.createElement("canvas");
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  g.fillStyle = "#fbf8dd";
  g.fillRect(0, 0, w, h);
  // линовка
  g.strokeStyle = "rgba(102,12,35,.12)";
  for (let y = 22; y < h; y += 22) {
    g.beginPath();
    g.moveTo(0, y + 0.5);
    g.lineTo(w, y + 0.5);
    g.stroke();
  }
  // «блокнот» цвета товара
  const bw = Math.min(70, h * 0.5);
  const bh = bw * 1.35;
  const bx = 22;
  const by = (h - bh) / 2;
  g.fillStyle = p.color;
  g.beginPath();
  g.roundRect(bx, by, bw, bh, 5);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.18)";
  g.fillRect(bx + 4, by, 3, bh);
  // текст
  const tx = bx + bw + 22;
  g.fillStyle = "#660c23";
  g.font = `400 ${Math.round(Math.min(26, h * 0.2))}px Georgia, serif`;
  g.fillText(p.title, tx, h / 2 - 6, w - tx - 140);
  g.globalAlpha = 0.6;
  g.font = `400 13px system-ui, sans-serif`;
  g.fillText(p.sub, tx, h / 2 + 18, w - tx - 140);
  g.globalAlpha = 1;
  g.font = `400 ${Math.round(Math.min(22, h * 0.17))}px Georgia, serif`;
  g.textAlign = "right";
  g.fillText(p.price, w - 22, h / 2 + 6);
  return c.toDataURL("image/png");
}

export default function CrumpleOut({ rect, onDone, ...p }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"paper" | "crumple" | "fly" | "fallback">("paper");
  const src = useMemo(() => paintSlip(rect.width, rect.height, p), []); // eslint-disable-line react-hooks/exhaustive-deps
  const scene = Math.round(rect.height * 2.2);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  // сминаем сами: «зажимаем» лист с клавиатуры (пробел), как только библиотека готова
  useEffect(() => {
    let tries = 0;
    const iv = setInterval(() => {
      const hit = root.current?.querySelector<HTMLElement>(".paper-crumple-hit");
      if (hit) hit.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
      if (++tries > 20) {
        clearInterval(iv);
        // WebGL не поднялся — запасной CSS-вариант
        setPhase((ph) => (ph === "paper" ? "fallback" : ph));
      }
    }, 90);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (phase === "crumple") {
      const t = setTimeout(() => setPhase("fly"), 1150);
      return () => clearTimeout(t);
    }
    if (phase === "fly" || phase === "fallback") {
      const t = setTimeout(finish, 750);
      return () => clearTimeout(t);
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const onState = (st: PaperCrumpleState) => {
    if (st === "holding") setPhase((ph) => (ph === "paper" ? "crumple" : ph));
  };

  return createPortal(
    <div
      ref={root}
      className={s.out}
      data-phase={phase}
      aria-hidden
      style={{ left: rect.left, top: rect.top - (scene - rect.height) / 2, width: rect.width, height: scene }}
    >
      {phase === "fallback" ? (
        <img src={src} alt="" className={s.flat} style={{ top: (scene - rect.height) / 2, height: rect.height }} />
      ) : (
        <PaperCrumple
          src={src}
          width={rect.width}
          height={rect.height}
          sceneHeight={scene}
          imageFit="cover"
          releaseBehavior="stay"
          crumpleAmount={1}
          crumpleDuration={0.9}
          foldCount={8}
          wrinkleDepth={0.85}
          draggable={false}
          returnToOrigin={false}
          shadow
          shadowOpacity={0.2}
          paperColor="#fbf8dd"
          onStateChange={onState}
          onError={() => setPhase("fallback")}
        />
      )}
    </div>,
    document.body,
  );
}
