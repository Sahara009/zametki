"use client";

import { useState } from "react";
import s from "./ContactForm.module.css";

export default function ContactForm({ kind = "message" }: { kind?: "message" | "drop" }) {
  const [st, setSt] = useState<"idle" | "sending" | "ok" | "err">("idle");
  const [err, setErr] = useState("");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSt("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, kind }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setSt("ok");
    } catch (x) {
      setErr(x instanceof Error && x.message ? x.message : "Не получилось отправить");
      setSt("err");
    }
  };

  if (st === "ok")
    return (
      <div className={s.ok}>
        <p className="hand">{kind === "drop" ? "записали! напомним перед дропом" : "получили! ответим совсем скоро"}</p>
      </div>
    );

  return (
    <form className={s.form} onSubmit={submit} data-kind={kind}>
      {kind === "message" && (
        <label>
          Как вас зовут
          <input name="name" maxLength={80} autoComplete="name" />
        </label>
      )}
      <label>
        {kind === "drop" ? "Telegram или email — напомним" : "Telegram, телефон или email"}
        <input name="contact" required maxLength={120} />
      </label>
      {kind === "message" && (
        <label>
          Сообщение
          <textarea name="text" required rows={5} maxLength={2000} />
        </label>
      )}
      <input name="website" tabIndex={-1} autoComplete="off" className="visually-hidden" aria-hidden />
      {st === "err" && <p className={s.err}>{err}</p>}
      <button className="btn btn--pink" disabled={st === "sending"}>
        {st === "sending" ? "Отправляем…" : kind === "drop" ? "Напомнить" : "Отправить"}
      </button>
    </form>
  );
}
