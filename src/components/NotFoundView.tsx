"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LADYBUG } from "@/lib/brand-paths";
import { onFrame, prefersReducedMotion } from "@/lib/motion";
import s from "./NotFound.module.css";

/** 404: коровка уползла за край страницы. Нажмите на неё — вернётся по своим следам. */
const TRAIL = "M70 150 C 160 60, 260 230, 360 140 S 520 60, 640 120";

export default function NotFoundView() {
  const path = useRef<SVGPathElement>(null);
  const bug = useRef<SVGGElement>(null);
  const [back, setBack] = useState(false);
  const [dots, setDots] = useState<{ x: number; y: number; a: number }[]>([]);

  const place = (t: number, rev = false) => {
    const p = path.current!;
    const L = p.getTotalLength();
    const a = p.getPointAtLength(t * L);
    const b = p.getPointAtLength(Math.min(L, t * L + 1));
    const c = p.getPointAtLength(Math.max(0, t * L - 1));
    const ang = (Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI + 90 + (rev ? 180 : 0);
    bug.current!.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${ang}) scale(0.11) translate(-960 -520)`);
  };

  useEffect(() => {
    const p = path.current!;
    const L = p.getTotalLength();
    const list = [];
    for (let d = 20; d < L - 30; d += 22) {
      const a = p.getPointAtLength(d);
      const b = p.getPointAtLength(d + 1);
      list.push({ x: a.x, y: a.y, a: Math.atan2(b.y - a.y, b.x - a.x) });
    }
    setDots(list);
    place(1);
  }, []);

  const call = () => {
    if (back) return;
    setBack(true);
    if (prefersReducedMotion()) return place(0.02, true);
    let t = 1;
    const stop = onFrame((dt) => {
      t -= dt / 2.6;
      const e = Math.max(0.02, t);
      place(e, true);
      if (t <= 0.02) stop();
    });
  };

  return (
    <div className={`container ${s.page}`}>
      <div className={s.sheet}>
        <p className={s.code}>404</p>
        <h1 className="h2">Эту страницу ещё не записали</h1>
        <p className="lead">Похоже, коровка утащила её с собой. Позовите её — или вернитесь на главную.</p>
        <svg className={s.trail} viewBox="0 0 700 260" aria-hidden>
          <path ref={path} d={TRAIL} fill="none" stroke="none" />
          {dots.map((d, i) => (
            <g key={i} transform={`translate(${d.x} ${d.y}) rotate(${(d.a * 180) / Math.PI})`} opacity={back ? 0.15 : 0.5} className={s.step}>
              <circle cx="0" cy={i % 2 ? -5 : 5} r="2.2" fill="currentColor" />
            </g>
          ))}
          <g ref={bug} className={s.bug} onClick={call} role="button" aria-label="Позвать коровку">
            <path d={LADYBUG.body} />
            {LADYBUG.spots.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </svg>
        <div className={s.actions}>
          <button className="btn btn--burgundy" onClick={call} disabled={back}>
            {back ? "вернулась!" : "Позвать коровку"}
          </button>
          <Link href="/" className="btn btn--ghost">
            На главную
          </Link>
        </div>
      </div>
    </div>
  );
}
