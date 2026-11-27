import { LADYBUG, SPIRAL } from "@/lib/brand-paths";
import type { CharmId } from "@/lib/data";

/**
 * Рисунки шармов. Система координат: точка подвеса (0,0) — верх колечка,
 * сам шарм висит вниз, ширина ≈ 36, высота ≈ 46.
 */
const GOLD = "#c9a64a";
const GOLD_D = "#8c6f22";

const ring = (
  <>
    <circle cx="0" cy="4" r="3.6" fill="none" stroke={GOLD} strokeWidth="1.8" />
    <circle cx="-1" cy="3" r="1" fill="#f3e2a6" opacity=".7" />
  </>
);

// масштабирование брендовых путей в рамку шарма
function fitPath(viewBox: string, size: number, dy: number) {
  const [x, y, w, h] = viewBox.split(" ").map(Number);
  const k = size / Math.max(w, h);
  return `translate(${-(x + w / 2) * k} ${dy - y * k}) scale(${k})`;
}

export function CharmArt({ id, letter = "z" }: { id: CharmId; letter?: string }) {
  switch (id) {
    case "ladybug":
      return (
        <g>
          {ring}
          <circle cx="0" cy="25" r="17" fill="#fafad4" stroke={GOLD} strokeWidth="2" />
          <g transform={fitPath(LADYBUG.viewBox, 24, 12.5)} fill="#660c23">
            <path d={LADYBUG.body} />
            {LADYBUG.spots.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </g>
      );
    case "spiral":
      return (
        <g>
          {ring}
          <circle cx="0" cy="25" r="16" fill="#660c23" stroke={GOLD} strokeWidth="2" />
          <g transform={fitPath(SPIRAL.viewBox, 22, 14)} fill="#eda7b1">
            <path d={SPIRAL.d} />
          </g>
        </g>
      );
    case "moon":
      return (
        <g>
          {ring}
          <path
            d="M6 9 C-12 10 -16 34 2 42 C-6 34 -6 18 6 9 Z"
            fill={GOLD}
            stroke={GOLD_D}
            strokeWidth="1"
            transform="translate(2 0)"
          />
          <circle cx="-4" cy="22" r="1.4" fill="#fafad4" opacity=".8" />
        </g>
      );
    case "key":
      return (
        <g fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {ring}
          <circle cx="0" cy="15" r="7" />
          <path d="M0 22 V44 M0 36 H6 M0 41 H5" />
          <circle cx="0" cy="15" r="2.5" stroke={GOLD_D} strokeWidth="1.5" />
        </g>
      );
    case "cherry":
      return (
        <g>
          {ring}
          <path d="M0 8 C-2 16 -8 24 -9 30 M0 8 C3 16 8 22 9 30" fill="none" stroke="#5b6b12" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M0 9 C6 6 11 8 12 12 C7 13 3 12 0 9Z" fill="#7f8f1f" />
          <circle cx="-9" cy="35" r="7.5" fill="#8f1230" />
          <circle cx="9" cy="35" r="7.5" fill="#a3163a" />
          <circle cx="-11.5" cy="32" r="2" fill="#fff" opacity=".45" />
          <circle cx="6.5" cy="32" r="2" fill="#fff" opacity=".45" />
        </g>
      );
    case "star":
      return (
        <g>
          {ring}
          <path
            d="M0 8 L5 20 L18 21 L8 29 L11 42 L0 35 L-11 42 L-8 29 L-18 21 L-5 20 Z"
            fill="#fafad4"
            stroke={GOLD}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      );
    case "leaf":
      return (
        <g>
          {ring}
          <path d="M0 8 C14 16 14 36 0 46 C-14 36 -14 16 0 8Z" fill="#a89000" stroke="#6f5f00" strokeWidth="1.2" />
          <path d="M0 10 V44 M0 22 L7 17 M0 30 L-7 25 M0 37 L6 33" stroke="#6f5f00" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </g>
      );
    case "bead":
      return (
        <g>
          {ring}
          <rect x="-1" y="7" width="2" height="5" fill={GOLD} />
          <circle cx="0" cy="25" r="13" fill="#eda7b1" stroke="#660c23" strokeWidth="1.5" />
          <ellipse cx="-4" cy="20" rx="4" ry="2.5" fill="#fff" opacity=".35" />
          <text
            x="0"
            y="30"
            textAnchor="middle"
            fontSize="15"
            fontFamily="var(--font-serif)"
            fill="#660c23"
          >
            {letter.slice(0, 1)}
          </text>
        </g>
      );
  }
}

/** Отдельная иконка шарма (для списков выбора). */
export function CharmIcon({ id, letter, size = 56 }: { id: CharmId; letter?: string; size?: number }) {
  return (
    <svg viewBox="-24 -2 48 52" width={size} height={size} aria-hidden>
      <CharmArt id={id} letter={letter} />
    </svg>
  );
}

/** Длина «тела» шарма от точки подвеса до центра масс — для физики. */
export const CHARM_MASS_OFFSET = 26;
