/**
 * Верле-цепочки для шармов. Без зависимостей, ~0.1 мс на шарм за кадр.
 * Точка 0 — подвес (закреплена), последние — тело шарма (тяжелее).
 */

export interface Pt {
  x: number;
  y: number;
  px: number;
  py: number;
  inv: number; // обратная масса; 0 = закреплена
}

export interface Chain {
  pts: Pt[];
  len: number[]; // длины сегментов
  grabbed: boolean;
  gx: number;
  gy: number;
}

export interface SimOpts {
  gravity: number; // px/s²
  damping: number; // 0..1, за подшаг
  iterations: number;
}

export const DEFAULT_SIM: SimOpts = { gravity: 2200, damping: 0.988, iterations: 8 };

export function makeChain(ax: number, ay: number, links: number, linkLen: number, bodyLen: number, drop = 0, side = 0): Chain {
  const pts: Pt[] = [];
  const len: number[] = [];
  const total = links * linkLen + bodyLen;
  for (let i = 0; i <= links + 1; i++) {
    const along = i <= links ? i * linkLen : total;
    // при «падении» цепочка стартует над подвесом и чуть сбоку
    const x = ax + (drop ? side * (along / total) * 30 : 0);
    const y = drop ? ay - drop + along * 0.25 : ay + along;
    pts.push({ x, y, px: x, py: y, inv: i === 0 ? 0 : i === links + 1 ? 0.35 : 1 });
    if (i > 0) len.push(i <= links ? linkLen : bodyLen);
  }
  return { pts, len, grabbed: false, gx: 0, gy: 0 };
}

export function stepChain(c: Chain, ax: number, ay: number, dt: number, o: SimOpts, wind = 0): number {
  const p0 = c.pts[0];
  p0.x = p0.px = ax;
  p0.y = p0.py = ay;
  const g = o.gravity * dt * dt;
  let energy = 0;
  for (let i = 1; i < c.pts.length; i++) {
    const p = c.pts[i];
    const vx = (p.x - p.px) * o.damping;
    const vy = (p.y - p.py) * o.damping;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + wind * dt * dt;
    p.y += vy + g;
    energy += vx * vx + vy * vy;
  }
  const last = c.pts[c.pts.length - 1];
  if (c.grabbed) {
    last.x = c.gx;
    last.y = c.gy;
  }
  for (let k = 0; k < o.iterations; k++) {
    for (let i = 0; i < c.len.length; i++) {
      const a = c.pts[i];
      const b = c.pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = (d - c.len[i]) / d;
      const wa = a.inv;
      const wb = c.grabbed && i + 1 === c.len.length ? 0 : b.inv;
      const sum = wa + wb;
      if (!sum) continue;
      a.x += dx * diff * (wa / sum);
      a.y += dy * diff * (wa / sum);
      b.x -= dx * diff * (wb / sum);
      b.y -= dy * diff * (wb / sum);
    }
  }
  return energy;
}

/** Угол последнего сегмента (тела шарма) в градусах для SVG rotate(). */
export function bodyAngle(c: Chain): number {
  const n = c.pts.length;
  const a = c.pts[n - 2];
  const b = c.pts[n - 1];
  return (Math.atan2(-(b.x - a.x), b.y - a.y) * 180) / Math.PI;
}
