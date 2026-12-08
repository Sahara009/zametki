import s from "./OrnamentEdge.module.css";

/**
 * Кружевной край из филиграни ключа: секция «начинается» и «заканчивается» резными формами,
 * как в референсе. Рисуется цветом самой секции (background: inherit) — без шва.
 * Секция-родитель: position: relative и сплошной background-color.
 */
export default function OrnamentEdge({ side = "top" }: { side?: "top" | "bottom" }) {
  return <div className={s.edge} data-side={side} aria-hidden />;
}
