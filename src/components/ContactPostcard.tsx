"use client";

import { useState } from "react";
import s from "./ContactPostcard.module.css";

/**
 * «Напишите нам» — открытка из брендбука (postcard-girl.svg) целиком:
 * слева девушка за столиком и надпись, справа строчки адреса — на них и пишут.
 * Поля лежат прямо на нарисованных линиях; «Отправить» ставит на марку почтовый штемпель.
 * На телефоне открытка остаётся картинкой, а строчки переезжают под неё.
 */
export default function ContactPostcard() {
  const [st, setSt] = useState<"idle" | "sending" | "ok" | "err">("idle");
  const [err, setErr] = useState("");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSt("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, kind: "message" }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setSt("ok");
    } catch (x) {
      setErr(x instanceof Error && x.message ? x.message : "Не получилось отправить");
      setSt("err");
    }
  };

  const sent = st === "ok";

  return (
    <form className={s.wrap} onSubmit={submit} data-st={st} aria-label="Открытка-сообщение">
      <div className={s.card}>
        <div className={s.face}>
        <span className={`mask ${s.art}`} style={{ ["--m" as string]: "url(/brand/postcard-girl.svg)" }} aria-hidden />

        {/* марка: коровка на бордовом; после отправки сверху ложится штемпель */}
        <span className={s.stampBug} aria-hidden>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/ladybug.svg)" }} />
        </span>
        <span className={s.postmark} aria-hidden>
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="44" />
            <circle cx="60" cy="60" r="36" />
            <path d="M-10 34 q 15 -8 30 0 t 30 0 t 30 0 t 30 0 t 30 0 M-10 86 q 15 -8 30 0 t 30 0 t 30 0 t 30 0 t 30 0" />
            <text x="60" y="56" textAnchor="middle">ПОЛУЧЕНО</text>
            <text x="60" y="74" textAnchor="middle" className={s.pmDate}>
              zametki
            </text>
          </svg>
        </span>
        </div>

        <div className={s.fields}>
          <p className={`hand ${s.greet}`}>Дорогая zametki.journal!</p>
          <input className={`${s.line} ${s.l1}`} name="name" maxLength={80} autoComplete="name" placeholder="как вас зовут" aria-label="Как вас зовут" disabled={sent} />
          <input className={`${s.line} ${s.l2}`} name="contact" required maxLength={120} placeholder="telegram, телефон или email" aria-label="Telegram, телефон или email" disabled={sent} />
          <textarea className={`${s.line} ${s.l3}`} name="text" required rows={3} maxLength={2000} placeholder="ваше сообщение…" aria-label="Сообщение" disabled={sent} />
          <input name="website" tabIndex={-1} autoComplete="off" className="visually-hidden" aria-hidden />
        </div>
      </div>

      <div className={s.foot}>
        {st === "err" && <p className={s.err}>{err}</p>}
        {sent ? (
          <p className={`hand ${s.ok}`}>получили! ответим совсем скоро ♡</p>
        ) : (
          <button className="btn btn--pink" disabled={st === "sending"}>
            {st === "sending" ? "Отправляем…" : "Отправить открытку"}
          </button>
        )}
      </div>
    </form>
  );
}
