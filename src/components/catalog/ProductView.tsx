"use client";

import Link from "next/link";
import { useState } from "react";
import { LEAD_TIME, CHARMS, CORDS, POCKETS, COLORS, FORMATS, LEATHERS, PAPERS, PRODUCTS, byId, type Product } from "@/lib/data";
import { rub } from "@/lib/pricing";
import { cart } from "@/lib/store";
import NotebookStage from "../notebook/NotebookStage";
import ProductCard from "./ProductCard";
import s from "./Product.module.css";

export default function ProductView({ p }: { p: Product }) {
  const [added, setAdded] = useState(false);
  const c = p.config;
  const rows: [string, string][] = [
    ["Формат", `${byId(FORMATS, c.format)?.name} · ${byId(FORMATS, c.format)?.size}`],
    ["Кожа", LEATHERS.find((l) => l.id === c.leather)?.name ?? ""],
    ["Цвет", byId(COLORS, c.color)?.name ?? ""],
    ["Бумага", byId(PAPERS, c.paper)?.name ?? ""],
    ["Шнур-обмотка", byId(CORDS, c.cord)?.name.toLowerCase() ?? ""],
    ...((c.pockets ?? []).length
      ? ([["Кармашки", (c.pockets ?? []).map((id) => POCKETS.find((p) => p.id === id)?.name.toLowerCase()).filter(Boolean).join(", ")]] as [string, string][])
      : []),
  ];
  if (c.charms.length) rows.push(["Шармы", c.charms.map((id) => CHARMS.find((x) => x.id === id)?.name).join(", ")]);
  const more = PRODUCTS.filter((x) => x.slug !== p.slug && !x.drop).slice(0, 4);

  const add = () => {
    cart.add({ kind: "product", slug: p.slug, title: p.name, price: p.price, config: p.config });
    setAdded(true);
  };

  return (
    <>
      <div className={`container ${s.page}`}>
        <div className={s.stage}>
          <NotebookStage config={c} shake className={s.nb} />
          <p className={`hand ${s.hint}`}>потяните блокнот</p>
        </div>
        <div className={s.info}>
          <Link href="/catalog" className={s.back}>
            ← каталог
          </Link>
          {p.drop && <span className={`hand ${s.drop}`}>из дропа</span>}
          <h1 className="h1">{p.name}</h1>
          <p className="lead">{p.story}</p>
          <p className={s.price}>{rub(p.price)}</p>
          <p className={s.stock}>
            {p.drop
              ? p.stock
                ? `Готов, из дропа · осталось ${p.stock} шт. · отправим за 1–2 дня`
                : "Из дропа — всё разобрали. Можно собрать похожий в конструкторе"
              : `Это образец — сошьём такой же для вас за ${p.days ?? LEAD_TIME}`}
          </p>
          <div className={s.actions}>
            {added ? (
              <Link href="/cart" className="btn btn--pink">
                В корзине → оформить
              </Link>
            ) : (
              <button className="btn btn--pink" onClick={add}>
                {p.drop && p.stock ? "В корзину" : "Сшить такой же"}
              </button>
            )}
            <Link href={`/constructor?from=${p.slug}`} className="btn btn--ghost">
              Изменить в конструкторе
            </Link>
          </div>
          <dl className={s.specs}>
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {more.length > 0 && (
        <section className="container" style={{ paddingBottom: 120 }}>
          <h2 className="h3" style={{ marginBottom: 32 }}>
            Другие модели
          </h2>
          <div className={s.more}>
            {more.map((x, i) => (
              <ProductCard key={x.slug} p={x} i={i} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
