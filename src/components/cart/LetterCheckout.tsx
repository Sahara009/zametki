"use client";

import { useEffect, useRef, useState } from "react";
import { rub } from "@/lib/pricing";
import { PROMO_KEY, applyGift, checkPromo } from "@/lib/advent";
import type { CartItem } from "@/lib/store";
import s from "./Letter.module.css";

/**
 * Оформление заказа как письмо: поля вписаны прямо в текст от руки.
 * «Запечатать и отправить» — лист складывается в конверт, ставится сургуч с коровкой,
 * конверт улетает; одновременно уходит запрос на /api/orders.
 */

const plural = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? "блокнот" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "блокнота" : "блокнотов");

type St = "write" | "sealing" | "error";

export default function LetterCheckout({ items, total, onDone }: { items: CartItem[]; total: number; onDone: (id: string) => void }) {
  const [st, setSt] = useState<St>("write");
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const [promo, setPromo] = useState("");
  const qty = items.reduce((a, i) => a + i.qty, 0);
  // ключик из адвент-календаря: подставляем сохранённый промокод, сумму пересчитываем на лету
  // (окончательно сумму всё равно считает сервер)
  useEffect(() => {
    try {
      setPromo(localStorage.getItem(PROMO_KEY) ?? "");
    } catch {}
  }, []);
  const chk = promo.trim() ? checkPromo(promo) : null;
  const deal = chk?.ok ? applyGift(total, chk.gift) : null;
  const sum = deal ? deal.total : total;
  const today = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date());

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setErr("");
    setSt("sealing");
    const started = performance.now();
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customer: Object.fromEntries(data.entries()),
          items: items.map((i) => ({ kind: i.kind, slug: i.slug, qty: i.qty, config: i.config })),
          promo: promo.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Не получилось отправить письмо");
      try {
        if (promo.trim()) localStorage.removeItem(PROMO_KEY);
      } catch {}
      // даём анимации конверта доиграть
      const wait = Math.max(0, 2300 - (performance.now() - started));
      setTimeout(() => onDone(json.id), wait);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Ошибка сети");
      setSt("error");
    }
  };

  return (
    <div className={s.wrap} data-st={st}>
      <div className={s.envelopeBack} aria-hidden />
      <form ref={form} className={s.letter} onSubmit={submit} aria-label="Письмо-заказ">
        <span className={s.stamp} aria-hidden>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/ladybug.svg)", width: 30, height: 37, color: "var(--burgundy)" }} />
          <small>почта zametki</small>
        </span>
        <p className={s.date}>{today}</p>
        <p className={s.greet}>Дорогая zametki.journal!</p>

        <p>
          Меня зовут{" "}
          <input name="name" required maxLength={80} autoComplete="name" placeholder="ваше имя" value={name} onChange={(e) => setName(e.target.value)} aria-label="Имя" />. Я хочу
          забрать к себе {qty} {plural(qty)} на {deal && deal.discount > 0 ? <><del className={s.old}>{rub(total)}</del> {rub(sum)}</> : rub(total)}.
        </p>
        <p>
          Пришлите, пожалуйста, мой заказ через{" "}
          <select name="delivery" defaultValue="cdek" aria-label="Доставка">
            <option value="cdek">СДЭК</option>
            <option value="post">Почту России</option>
            <option value="pickup">самовывоз</option>
          </select>{" "}
          по адресу <input name="address" maxLength={240} autoComplete="street-address" placeholder="город, улица, дом" aria-label="Адрес" className={s.long} />.
        </p>
        <p>
          Связаться со мной лучше так:{" "}
          <input name="contact" required maxLength={80} placeholder="телефон или @telegram" aria-label="Телефон или Telegram" />, а ещё можно написать на{" "}
          <input name="email" type="email" maxLength={120} autoComplete="email" placeholder="почту (по желанию)" aria-label="Email" />.
        </p>
        <p className={s.ps}>
          P.S. <textarea name="comment" rows={2} maxLength={1000} placeholder="пожелания, дата, к которой нужно успеть…" aria-label="Комментарий" />
        </p>
        <p className={s.ps}>
          P.P.S. А ещё у меня есть ключик из адвента:{" "}
          <input
            name="promo"
            value={promo}
            onChange={(e) => setPromo(e.target.value.toUpperCase())}
            maxLength={24}
            placeholder="промокод (если есть)"
            aria-label="Промокод"
            autoComplete="off"
            spellCheck={false}
            className={s.promo}
          />
          {chk && (
            <span className={chk.ok ? s.promoOk : s.promoBad} role="status">
              {chk.ok ? ` — ${chk.gift.title}${chk.gift.kind === "gift" ? ", положим в коробку" : ""} ✓` : ` — ${chk.reason.toLowerCase()}`}
            </span>
          )}
        </p>
        <p className={s.sign}>
          С теплом, <span>{name || "…"}</span>
        </p>

        {err && <p className={s.err}>{err}</p>}
        <div className={s.foot}>
          <button className={`btn btn--burgundy ${s.send}`} disabled={st === "sealing"}>
            <span className={s.seal} aria-hidden />
            {st === "sealing" ? "Запечатываем…" : "Запечатать и отправить"}
          </button>
          <small>оплата — после того, как мы подтвердим заказ. Отправляя письмо, вы соглашаетесь на обработку данных для связи по заказу.</small>
        </div>
      </form>
      <div className={s.envelopeFront} aria-hidden>
        <span className={s.flap} />
        <span className={s.wax}>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/ladybug.svg)", width: 22, height: 27, color: "#4a0819" }} />
        </span>
      </div>
    </div>
  );
}
