import s from "./TornEdge.module.css";

/**
 * Край оторванного листа — «настоящая» бумага, а не зубчатая линия.
 *
 * Из чего складывается материал (по разбору фото разрыва):
 *  1. фрактальная кромка: крупная волна + средние выступы + мелкие зубчики волокон;
 *  2. светлая «сердцевина» — полоска переменной ширины: разрыв идёт наискосок через толщу
 *     листа, поэтому местами белой кромки почти нет, а местами она широкая;
 *  3. ворс: короткие волоски из сердцевины и «пушистость» края (feTurbulence + feDisplacementMap);
 *  4. зерно бумаги на самом листе и лёгкое затемнение у разрыва (кромка чуть приподнята);
 *  5. мягкая контактная тень переменной плотности на секцию под листом.
 *
 * SVG не растягивается по ширине (preserveAspectRatio slice), поэтому волокна и шум
 * одинаковые на телефоне и на большом экране.
 * Кладётся внутрь секции (position: relative), рисуется над её верхним (или под нижним) краем.
 */

function mulberry(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 2400;
const H = 72;

/** гладкий 1D-шум из нескольких октав (value noise с косинусной интерполяцией) */
function fbm(seed: number) {
  const r = mulberry(seed);
  const octaves = [
    { step: 260, amp: 13 },
    { step: 70, amp: 6 },
    { step: 18, amp: 2.6 },
    { step: 5, amp: 1.1 },
  ].map((o) => ({ ...o, v: Array.from({ length: Math.ceil(W / o.step) + 3 }, () => r() * 2 - 1) }));
  return (x: number) => {
    let y = 0;
    for (const o of octaves) {
      const f = Math.max(0, x) / o.step;
      const i = Math.floor(f) % (o.v.length - 1);
      const t = (1 - Math.cos((f - Math.floor(f)) * Math.PI)) / 2;
      y += (o.v[i] * (1 - t) + o.v[i + 1] * t) * o.amp;
    }
    return y;
  };
}

const f1 = (n: number) => n.toFixed(1);

function build(seed: number) {
  const r = mulberry(seed * 7 + 3);
  const edgeN = fbm(seed);
  const coreN = fbm(seed + 101);
  const base = H * 0.56;
  const sheet: [number, number][] = [];
  const core: [number, number][] = [];
  for (let x = 0; x <= W; x += 3) {
    const y = base + edgeN(x);
    sheet.push([x, y]);
    // ширина белой кромки 0…~9px, местами пропадает совсем
    const w = Math.max(0, coreN(x) * 0.5 + 3.2);
    core.push([x, y - w]);
  }
  // низ контура: лист уходит чуть ниже svg (стык с секцией), сердцевина — только узкая полоса над кромкой
  const close = (pts: [number, number][], dy = 0, bottom = H + 6) =>
    `M0 ${bottom} L${pts.map(([x, y]) => `${f1(x)} ${f1(y + dy)}`).join(" L")} L${W} ${bottom} Z`;

  // ворс: волоски только там, где видна сердцевина
  let hairs = "";
  for (let i = 0; i < 520; i++) {
    const k = Math.floor(r() * core.length);
    const [x, y] = core[k];
    if (sheet[k][1] - y < 1.2) continue;
    const len = 1.5 + r() * 5;
    const a = -Math.PI / 2 + (r() - 0.5) * 1.8;
    const bend = (r() - 0.5) * 3;
    hairs += `M${f1(x)} ${f1(y + 0.6)}q${f1(Math.cos(a) * len * 0.5 + bend)} ${f1(Math.sin(a) * len * 0.5)} ${f1(Math.cos(a) * len)} ${f1(Math.sin(a) * len)}`;
  }
  return { sheet: close(sheet), core: close(core, 0, base + 20), shadow: close(core, -3, base + 20), hairs };
}

export default function TornEdge({
  seed = 1,
  color = "var(--cream)",
  core = "rgba(255,255,250,.92)",
  side = "top",
  shadow = true,
}: {
  seed?: number;
  /** цвет листа (= фон секции) */
  color?: string;
  /** цвет «сердцевины» на разрыве */
  core?: string;
  side?: "top" | "bottom";
  shadow?: boolean;
}) {
  const g = build(seed);
  const id = `te${seed}${side[0]}`;
  // маска листа: сам лист рисуется НЕ отдельным цветом, а фоном секции (background: inherit),
  // поэтому у края та же заливка, крапинки и зерно, что и у секции — шва нет
  const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${g.sheet}"/></svg>`;
  const mask = `url("data:image/svg+xml,${encodeURIComponent(maskSvg)}")`;
  return (
    <>
      <svg className={s.edge} data-side={side} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden>
        <defs>
          {/* пушистый край сердцевины */}
          <filter id={`${id}f`} x="0" y="-30%" width="100%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9 0.35" numOctaves="2" seed={seed} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id={`${id}s`} x="-5%" y="-80%" width="110%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        {shadow && <path className={s.shadow} d={g.shadow} filter={`url(#${id}s)`} />}
        <g filter={`url(#${id}f)`}>
          <path d={g.core} fill={core} />
          <path d={g.hairs} fill="none" stroke={core} strokeWidth="0.7" strokeLinecap="round" />
        </g>
      </svg>
      <div className={s.sheet} data-side={side} style={{ ["--edge-mask" as string]: mask, ["--edge-fallback" as string]: color }} aria-hidden />
    </>
  );
}
