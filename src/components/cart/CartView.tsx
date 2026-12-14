"use client";

import Link from "next/link";
import { useState } from "react";
import { COLORS, FORMATS, LEATHERS, byId } from "@/lib/data";
import { rub } from "@/lib/pricing";
import { cart, cartTotal, useCart } from "@/lib/store";
import Notebook from "../notebook/Notebook";
import LetterCheckout from "./LetterCheckout";
import CrumpleOut from "./CrumpleOut";
import { prefersReducedMotion } from "@/lib/motion";
import type { CartItem } from "@/lib/store";
import s from "./Cart.module.css";

type State = { kind: "idle" } | { kind: "done"; id: string };
type Out = { key: string; rect: { left: number; top: number; width: number; height: number }; item: CartItem };

/** куда ведёт клик по товару: готовый блокнот — на его страницу, свой — в конструктор с этой сборкой */
const hrefOf = (i: CartItem) =>
  i.kind === "product" && i.slug ? `/catalog/${i.slug}` : `/constructor?cfg=${encodeURIComponent(JSON.stringify(i.config))}`;

export default function CartView() {
  const items = useCart();
  const total = cartTotal(items);
  const [st, setSt] = useState<State>({ kind: "idle" });
  const [out, setOut] = useState<Out[]>([]);
  // «убрать»: строка превращается в листок и сминается, потом товар удаляется
  const removeItem = (i: CartItem, e: React.MouseEvent<HTMLButtonElement>) => {
    const row = e.currentTarget.closest("li");
    if (!row || prefersReducedMotion()) return cart.remove(i.key);
    const r = row.getBoundingClientRect();
    setOut((o) => [...o, { key: i.key, item: i, rect: { left: r.left, top: r.top, width: r.width, height: r.height } }]);
  };

  if (st.kind === "done")
    return (
      <div className={`container pat pat--mark ${s.page} ${s.done}`}>
        <span className={`mask ${s.doneArt}`} style={{ ["--m" as string]: "url(/brand/logo-stamp.svg)" }} aria-hidden />
        <h1 className="h2">Заказ записан</h1>
        <p className="lead">
          Номер заказа — <b>{st.id}</b>. Мы напишем вам в течение дня, чтобы подтвердить детали и доставку.
        </p>
        <p className="hand" style={{ fontSize: 28, color: "var(--pink)" }}>
          хорошо, что мы это записали
        </p>
        <Link href="/catalog" className="btn">
          Вернуться в каталог
        </Link>
      </div>
    );

  if (!items.length)
    return (
      <div className={`container pat pat--mark ${s.page} ${s.done}`}>
        <span className={`mask ${s.emptyArt}`} style={{ ["--m" as string]: "url(/brand/ill-dots.svg)" }} aria-hidden />
        <h1 className="h2">Корзина пока пуста</h1>
        <p className="lead">Загляните в каталог или соберите свой блокнот.</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <Link href="/catalog" className="btn">
            Каталог
          </Link>
          <Link href="/constructor" className="btn btn--ghost">
            Конструктор
          </Link>
        </div>
      </div>
    );

  return (
    <div className={`container pat pat--mark ${s.page}`}>
      <h1 className="h1">Корзина</h1>
      <div className={s.grid}>
        <ul className={s.list}>
          {items.map((i) => (
            <li key={i.key} className={s.item} data-out={out.some((o) => o.key === i.key) ? "1" : "0"}>
              <Link href={hrefOf(i)} className={s.thumb} aria-label={`Открыть: ${i.title}`}>
                <Notebook config={i.config} />
              </Link>
              <div className={s.itemInfo}>
                <Link href={hrefOf(i)} className={s.itemLink}>
                  <b>{i.title}</b>
                </Link>
                <small>
                  {byId(FORMATS, i.config.format)?.name} · {LEATHERS.find((l) => l.id === i.config.leather)?.name} ·{" "}
                  {byId(COLORS, i.config.color)?.name}
                  {i.config.initials ? ` · «${i.config.initials}»` : ""}
                  {i.config.charms.length ? ` · шармов: ${i.config.charms.length}` : ""}
                  {i.config.pockets?.length ? ` · кармашков: ${i.config.pockets.length}` : ""}
                  {i.config.charmNote ? ` · ещё шармы: «${i.config.charmNote}»` : ""}
                </small>
                <div className={s.qty}>
                  <button onClick={() => cart.setQty(i.key, i.qty - 1)} aria-label="Меньше">
                    −
                  </button>
                  <span>{i.qty}</span>
                  <button onClick={() => cart.setQty(i.key, i.qty + 1)} aria-label="Больше">
                    +
                  </button>
                </div>
              </div>
              <div className={s.itemPrice}>
                <span>{rub(i.price * i.qty)}</span>
                <button className={s.remove} onClick={(e) => removeItem(i, e)} disabled={out.some((o) => o.key === i.key)}>
                  убрать
                </button>
              </div>
            </li>
          ))}
        </ul>

        {out.map((o) => (
          <CrumpleOut
            key={o.key}
            rect={o.rect}
            title={o.item.title}
            sub={`${LEATHERS.find((l) => l.id === o.item.config.leather)?.name ?? ""} · ${byId(COLORS, o.item.config.color)?.name ?? ""}`}
            price={rub(o.item.price * o.item.qty)}
            color={byId(COLORS, o.item.config.color)?.hex ?? "#660c23"}
            onDone={() => {
              cart.remove(o.key);
              setOut((list) => list.filter((x) => x.key !== o.key));
            }}
          />
        ))}

        <LetterCheckout
          items={items}
          total={total}
          onDone={(id) => {
            cart.clear();
            setSt({ kind: "done", id });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>
    </div>
  );
}
