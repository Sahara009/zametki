import s from "./BugSprite.module.css";

/**
 * Божья коровка «сверху» в стиле бренда: розовые надкрылья, бордовые пятна и обводка.
 * Части анимируются через data-атрибуты/CSS-переменные:
 *  data-walk="1"   — лапки идут «треногой» (скорость: --gait, сек на шаг)
 *  --open (0..1)   — надкрылья раскрываются, под ними видны прозрачные крылья
 * Голова смотрит вверх (−Y). Точка «носа» — (50, 4) во viewBox 0 0 100 124.
 */
export default function BugSprite({ className, style, walk = false, ink = "#660c23", hollow = false }: {
  className?: string;
  style?: React.CSSProperties;
  walk?: boolean;
  ink?: string;
  /** без брюшка и крыльев: под надкрыльями — то, что лежит под коровкой (для «погружения») */
  hollow?: boolean;
}) {
  const legs = [
    // [сторона, ряд, x0, y0, x1, y1, x2, y2]
    ["L", 1, 30, 52, 16, 44, 9, 32],
    ["L", 2, 24, 72, 9, 72, 2, 80],
    ["L", 3, 30, 94, 16, 102, 11, 114],
    ["R", 1, 70, 52, 84, 44, 91, 32],
    ["R", 2, 76, 72, 91, 72, 98, 80],
    ["R", 3, 70, 94, 84, 102, 89, 114],
  ] as const;
  return (
    <svg className={`${s.bug} ${className ?? ""}`} style={style} viewBox="0 0 100 124" data-walk={walk ? "1" : "0"} data-hollow={hollow ? "1" : "0"} aria-hidden>
      <g fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        {legs.map(([side, row, x0, y0, x1, y1, x2, y2]) => (
          <path
            key={`${side}${row}`}
            className={s.leg}
            data-g={(side === "L" ? row % 2 : (row + 1) % 2) ? "a" : "b"}
            style={{ transformOrigin: `${x0}px ${y0}px` }}
            d={`M${x0} ${y0} L${x1} ${y1} L${x2} ${y2}`}
          />
        ))}
        {/* усики */}
        <path className={`${s.ant} ${s.antL}`} d="M45 20 C40 11 34 7 28 6" />
        <path className={`${s.ant} ${s.antR}`} d="M55 20 C60 11 66 7 72 6" />
      </g>
      <circle cx="28" cy="6" r="2.8" fill={ink} className={`${s.ant} ${s.antL}`} />
      <circle cx="72" cy="6" r="2.8" fill={ink} className={`${s.ant} ${s.antR}`} />

      {/* брюшко (видно в щели при раскрытии) */}
      <ellipse cx="50" cy="78" rx="26" ry="32" fill="#2a0a12" className={s.belly} />

      {/* прозрачные крылья — видны при раскрытии */}
      <g className={s.wings}>
        <path className={s.wingL} d="M48 40 C30 52 14 86 22 116 C34 108 44 80 49 46 Z" />
        <path className={s.wingR} d="M52 40 C70 52 86 86 78 116 C66 108 56 80 51 46 Z" />
      </g>

      {/* голова и переднеспинка — круглая, «пухлая» коровка */}
      <ellipse cx="50" cy="27" rx="13" ry="10" fill={ink} />
      <circle cx="44.5" cy="24" r="2.4" fill="#fafad4" />
      <circle cx="55.5" cy="24" r="2.4" fill="#fafad4" />
      <path d="M24 46 C26 32 74 32 76 46 C70 50 30 50 24 46 Z" fill={ink} />
      <ellipse cx="33" cy="42" rx="4.6" ry="3" fill="#fafad4" />
      <ellipse cx="67" cy="42" rx="4.6" ry="3" fill="#fafad4" />

      {/* надкрылья: вместе — почти идеальный круг */}
      <g className={s.elyL}>
        <path d="M50 40 A37 37 0 0 0 50 114 Z" fill="var(--bug-shell, #eda7b1)" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="35" cy="60" r="6.5" fill={ink} />
        <circle cx="25" cy="82" r="6" fill={ink} />
        <circle cx="38" cy="100" r="6" fill={ink} />
        <path d="M22 66 C19 74 19 82 21 88" stroke="#fff" strokeOpacity=".55" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </g>
      <g className={s.elyR}>
        <path d="M50 40 A37 37 0 0 1 50 114 Z" fill="var(--bug-shell, #eda7b1)" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="65" cy="60" r="6.5" fill={ink} />
        <circle cx="75" cy="82" r="6" fill={ink} />
        <circle cx="62" cy="100" r="6" fill={ink} />
      </g>
      <circle className={s.seamSpot} cx="50" cy="50" r="5.5" fill={ink} />
    </svg>
  );
}
