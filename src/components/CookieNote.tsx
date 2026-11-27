"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import s from "./CookieNote.module.css";

const KEY = "zj-cookies";

/**
 * Оповещение о куки — записка на скотче. Появляется через пару секунд после открытия,
 * по «хорошо» улетает вниз. Выбор хранится в localStorage (zj-cookies: all | essential).
 */
export default function CookieNote() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
    } catch {
      return;
    }
    const start = () => {
      const t = setTimeout(() => setShow(true), 2200);
      return () => clearTimeout(t);
    };
    if (document.documentElement.dataset.loading) {
      const on = () => start();
      window.addEventListener("zj:opened", on, { once: true });
      return () => window.removeEventListener("zj:opened", on);
    }
    return start();
  }, []);

  const choose = (v: "all" | "essential") => {
    try {
      localStorage.setItem(KEY, v);
    } catch {}
    window.dispatchEvent(new CustomEvent("zj:cookies", { detail: v }));
    setLeaving(true);
    setTimeout(() => setShow(false), 700);
  };

  if (!show) return null;
  return (
    <aside className={s.note} data-leaving={leaving ? "1" : "0"} role="dialog" aria-label="Файлы cookie">
      <span className={s.tape} aria-hidden />
      <span className={s.cookie} aria-hidden>
        <span className="mask" style={{ ["--m" as string]: "url(/brand/ladybug.svg)", width: 22, height: 27, color: "var(--burgundy)" }} />
      </span>
      <div className={s.text}>
        <p className={`hand ${s.title}`}>немного печенья</p>
        <p>
          Мы используем файлы cookie, чтобы корзина, черновик блокнота и ваш выбор темы не терялись. Подробнее — в{" "}
          <Link href="/contacts" className="wavy">
            контактах
          </Link>
          .
        </p>
        <div className={s.actions}>
          <button className="btn btn--burgundy" onClick={() => choose("all")}>
            Хорошо
          </button>
          <button className={`${s.min} wavy`} onClick={() => choose("essential")}>
            только нужные
          </button>
        </div>
      </div>
    </aside>
  );
}
