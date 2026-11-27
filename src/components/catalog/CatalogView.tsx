"use client";

import { useEffect, useMemo, useState } from "react";
import { LEATHERS, PRODUCTS, type TextureId } from "@/lib/data";
import ProductCard from "./ProductCard";
import GoneShelf from "./GoneShelf";
import s from "./Catalog.module.css";

type Filter = "all" | "drop" | TextureId;
type Sort = "new" | "cheap" | "expensive";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Все модели" },
  ...(PRODUCTS.some((p) => p.drop) ? [{ id: "drop" as Filter, label: "Дроп" }] : []),
  ...LEATHERS.map((l) => ({ id: l.id as Filter, label: l.name })),
];

export default function CatalogView() {
  const [f, setF] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("new");

  // ?f=… из ссылок на главной
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("f") as Filter | null;
    if (q && FILTERS.some((x) => x.id === q)) setF(q);
  }, []);
  const choose = (id: Filter) => {
    setF(id);
    const url = id === "all" ? "/catalog" : `/catalog?f=${id}`;
    window.history.replaceState(null, "", url);
  };

  const list = useMemo(() => {
    let l = PRODUCTS.filter((p) =>
      f === "all" ? !p.drop : f === "drop" ? p.drop : !p.drop && p.config.leather === f,
    );
    if (sort === "cheap") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "expensive") l = [...l].sort((a, b) => b.price - a.price);
    return l;
  }, [f, sort]);

  return (
    <div className={`container ${s.page}`}>
      <header className={s.head}>
        <p className="eyebrow">каталог · сошьём под заказ</p>
        <h1 className={s.title}>
          Модели <sup className={s.count}>{list.length}</sup>
        </h1>
      </header>

      <div className={s.bar}>
        <div className={s.chips} role="tablist" aria-label="Фильтр">
          {FILTERS.map((x) => (
            <button key={x.id} role="tab" aria-selected={f === x.id} className={s.chip} data-on={f === x.id ? "1" : "0"} onClick={() => choose(x.id)}>
              {x.label}
            </button>
          ))}
        </div>
        <label className={s.sort}>
          <span className="visually-hidden">Сортировка</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="new">сначала новые</option>
            <option value="cheap">сначала дешевле</option>
            <option value="expensive">сначала дороже</option>
          </select>
        </label>
      </div>

      {list.length ? (
        <div key={f + sort} className={s.grid}>
          {list.map((p, i) => (
            <ProductCard key={p.slug} p={p} i={i} n={i + 1} />
          ))}
        </div>
      ) : (
        <p className={`hand ${s.empty}`}>здесь пока ничего — загляните чуть позже</p>
      )}

      <GoneShelf />
    </div>
  );
}
