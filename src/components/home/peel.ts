/**
 * «Отклеивание» наклейки (по мотивам sticker-peel): угол наклейки отгибается по линии сгиба.
 *  — основная часть обрезается полуплоскостью (clip-path polygon);
 *  — «флажок» — копия наклейки, отражённая относительно линии сгиба: белая подложка с тенью.
 * Работает для наклеек любой формы: копия повторяет силуэт.
 */

export type Corner = 0 | 1 | 2 | 3; // tl, tr, br, bl
type P = [number, number];

export function nearestCorner(x: number, y: number, w: number, h: number): Corner {
  const left = x < w / 2;
  const top = y < h / 2;
  return (top ? (left ? 0 : 1) : left ? 3 : 2) as Corner;
}

function clipHalf(poly: P[], f: P, u: P, keepPositive: boolean): P[] {
  const side = (p: P) => ((p[0] - f[0]) * u[0] + (p[1] - f[1]) * u[1]) * (keepPositive ? 1 : -1);
  const out: P[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const sa = side(a);
    const sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

const poly = (pts: P[]) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;

/**
 * d — доля отгиба 0..1 (0 — лежит ровно).
 * pad — запас вокруг наклейки, чтобы не срезать её тень/обводку.
 */
export function applyPeel(inner: HTMLElement, wrap: HTMLElement, flap: HTMLElement, corner: Corner, d: number) {
  const w = inner.offsetWidth;
  const h = inner.offsetHeight;
  if (d < 0.004 || !w) {
    inner.style.clipPath = "";
    wrap.style.visibility = "hidden";
    return;
  }
  const pad = 4;
  const rect: P[] = [
    [-pad, -pad],
    [w + pad, -pad],
    [w + pad, h + pad],
    [-pad, h + pad],
  ];
  const C: P = [[0, 0], [w, 0], [w, h], [0, h]][corner] as P;
  // направление сгиба — к центру, слегка «косое», чтобы угол загибался естественно
  const cx = w / 2 - C[0];
  const cy = h / 2 - C[1];
  const len = Math.hypot(cx, cy) || 1;
  const u: P = [cx / len, cy / len];
  const L = d * len * 1.25;
  const F: P = [C[0] + u[0] * L, C[1] + u[1] * L];

  inner.style.clipPath = poly(clipHalf(rect, F, u, true));
  flap.style.clipPath = poly(clipHalf(rect, F, u, false));

  // отражение относительно линии сгиба: R = I − 2uuᵀ, t = 2(F·u)u
  const fu = F[0] * u[0] + F[1] * u[1];
  const a = 1 - 2 * u[0] * u[0];
  const b = -2 * u[0] * u[1];
  const dd = 1 - 2 * u[1] * u[1];
  wrap.style.transform = `matrix(${a},${b},${b},${dd},${2 * fu * u[0]},${2 * fu * u[1]})`;
  wrap.style.visibility = "visible";
}
