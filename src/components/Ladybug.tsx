import { LADYBUG } from "@/lib/brand-paths";

/** Порядок «проявления» пятнышек сверху вниз, попеременно слева/справа. */
export const SPOT_ORDER = [3, 2, 4, 1, 5, 0, 6];

interface Props {
  className?: string;
  /** сколько пятен показать (для прелоадера); по умолчанию все */
  spots?: number;
  title?: string;
}

export default function Ladybug({ className, spots = 7, title }: Props) {
  return (
    <svg
      className={className}
      viewBox={LADYBUG.viewBox}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path data-part="body" d={LADYBUG.body} />
      {SPOT_ORDER.map((idx, i) => (
        <path key={idx} data-part="spot" data-on={i < spots ? "1" : "0"} d={LADYBUG.spots[idx]} />
      ))}
    </svg>
  );
}
