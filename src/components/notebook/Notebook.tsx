import { COLORS, CORDS, FORMATS, byId, type NotebookConfig } from "@/lib/data";
import s from "./Notebook.module.css";

interface Props {
  config: NotebookConfig;
  className?: string;
  /** колечко для шармов (для CharmRig) */
  ringRef?: React.Ref<HTMLSpanElement>;
  /** показать колечко, даже если шармов нет */
  showRing?: boolean;
  /** не рисовать шнур (в конструкторе шнур рисуется отдельно, на нём висят шармы) */
  noCord?: boolean;
}

/**
 * Рендер блокнота из конфига — одинаково в каталоге, конструкторе и корзине.
 * Только CSS-слои: цвет кожи, фактура, свет, строчка, застёжка, тиснение.
 */
export default function Notebook({ config, className, ringRef, showRing, noCord }: Props) {
  const color = byId(COLORS, config.color) ?? COLORS[0];
  const format = byId(FORMATS, config.format) ?? FORMATS[0];
  const cord = config.cord ? byId(CORDS, config.cord) : undefined;
  const light = color.id === "cream" || color.id === "pink";
  return (
    <div
      className={`${s.nb} ${className ?? ""}`}
      data-tex={config.leather}
      data-light={light ? "1" : "0"}
      style={
        {
          "--leather": color.hex,
          "--thread": color.thread,
          "--ratio": format.ratio,
          "--cord": cord?.hex ?? color.hex,
        } as React.CSSProperties
      }
    >
      <div className={s.pages} />
      <div className={s.cover}>
        <div className={s.tex} />
        <div className={s.light} />
        <div className={s.stitch} />
        <div className={s.spine} />
        {config.initials ? <span className={s.initials}>{config.initials}</span> : null}
        <span className={`mask ${s.mark}`} style={{ ["--m" as string]: "url(/brand/ladybug.svg)" }} />
        {cord && !noCord && <div className={s.cord} />}
      </div>
      {(showRing || config.charms.length > 0) && <span ref={ringRef} className={s.ring} />}
    </div>
  );
}
