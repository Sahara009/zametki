import Link from "next/link";
import { LEAD_TIME, LEATHERS, COLORS, byId, type Product } from "@/lib/data";
import { rub } from "@/lib/pricing";
import NotebookStage from "../notebook/NotebookStage";
import s from "./ProductCard.module.css";

export default function ProductCard({ p, i = 0, n }: { p: Product; i?: number; /** порядковый номер в каталоге */ n?: number }) {
  const leather = LEATHERS.find((l) => l.id === p.config.leather);
  const color = byId(COLORS, p.config.color);
  return (
    <Link href={`/catalog/${p.slug}`} className={s.card} data-reveal style={{ ["--d" as string]: `${(i % 4) * 0.07}s` }}>
      <div className={s.stage}>
        <NotebookStage config={p.config} className={s.nb} breeze={false} />
        {p.drop && <span className={`${s.badge} hand`}>дроп</span>}
        {p.drop && <span className={`${s.badge} hand`}>{p.stock ? `дроп · осталось ${p.stock}` : "дроп · всё разобрали"}</span>}
        {n !== undefined && <span className={s.num}>{String(n).padStart(2, "0")}</span>}
        <span className={s.more}>смотреть →</span>
      </div>
      <div className={s.meta}>
        <div className={s.row}>
          <h3 className={s.name}>{p.name}</h3>
          <span className={s.price}>{rub(p.price)}</span>
        </div>
        <div className={s.row}>
          <p className={s.desc}>
            {leather?.name} · {color?.name}
          </p>
          <span className={s.stock}>{p.drop ? "готов" : `сошьём за ${p.days ?? LEAD_TIME}`}</span>
        </div>
      </div>
    </Link>
  );
}
