"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}
const pad = (n: number) => String(n).padStart(2, "0");

const word = (n: number, f: [string, string, string]) => (n % 10 === 1 && n % 100 !== 11 ? f[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? f[1] : f[2]);

export default function Countdown({ to, big = false, variant }: { to: string; big?: boolean; variant?: "tags" }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return <span suppressHydrationWarning>{variant === "tags" ? "" : "…"}</span>;
  const p = parts(new Date(to).getTime() - now);
  if (variant === "tags") {
    const cells: [number, string, string][] = [
      [p.d, word(p.d, ["день", "дня", "дней"]), "-3deg"],
      [p.h, word(p.h, ["час", "часа", "часов"]), "2deg"],
      [p.m, "минут", "-1.5deg"],
      [p.s, "секунд", "3deg"],
    ];
    return (
      <span className="cd-tags">
        {cells.map(([v, l, r], i) => (
          <span key={i} className="cd-tag" style={{ ["--r" as string]: r }}>
            <b>{i === 0 ? v : pad(v)}</b>
            <small>{l}</small>
          </span>
        ))}
      </span>
    );
  }
  if (big)
    return (
      <span style={{ display: "inline-flex", gap: "0.4em", fontVariantNumeric: "tabular-nums" }}>
        <span>{p.d}д</span>
        <span>{pad(p.h)}ч</span>
        <span>{pad(p.m)}м</span>
        <span>{pad(p.s)}с</span>
      </span>
    );
  return (
    <span style={{ fontVariantNumeric: "tabular-nums" }}>
      {p.d} д {pad(p.h)}:{pad(p.m)}:{pad(p.s)}
    </span>
  );
}
