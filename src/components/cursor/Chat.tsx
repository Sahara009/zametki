"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AUTHOR, FALLBACK, FAQ } from "@/lib/faq";
import s from "./Chat.module.css";

interface Msg {
  from: "me" | "author";
  text: string;
  k: number;
}

/** Окошко чата: частые вопросы, «автор» отвечает (ответы — из lib/faq.ts). */
export default function Chat({ onClose }: { onClose: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "author", text: "Привет! Я шью эти блокноты 🐞", k: 1 },
    { from: "author", text: "Выберите вопрос ниже или напишите свой — отвечу.", k: 2 },
  ]);
  const [typing, setTyping] = useState(false);
  const [asked, setAsked] = useState<Set<number>>(new Set());
  const [val, setVal] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const t = timers.current;
    return () => {
      window.removeEventListener("keydown", onKey);
      t.forEach(clearTimeout);
    };
  }, [onClose]);

  const answer = (lines: string[]) => {
    let delay = 500;
    lines.forEach((text, i) => {
      timers.current.push(window.setTimeout(() => setTyping(true), delay));
      delay += 700 + Math.min(1400, text.length * 18);
      timers.current.push(
        window.setTimeout(() => {
          setTyping(i < lines.length - 1);
          setMsgs((m) => [...m, { from: "author", text, k: Date.now() + i }]);
        }, delay),
      );
      delay += 250;
    });
  };

  const ask = (i: number) => {
    setAsked((a) => new Set(a).add(i));
    setMsgs((m) => [...m, { from: "me", text: FAQ[i].q, k: Date.now() }]);
    answer(FAQ[i].a);
  };
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = val.trim();
    if (!text) return;
    setVal("");
    setMsgs((m) => [...m, { from: "me", text, k: Date.now() }]);
    // простое сопоставление со списком частых вопросов
    const low = text.toLowerCase();
    const hit = FAQ.findIndex((f) => f.q.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 4).some((w) => low.includes(w.slice(0, -1))));
    answer(hit >= 0 ? FAQ[hit].a : FALLBACK);
  };

  return (
    <div className={s.chat} role="dialog" aria-label="Чат с автором">
      <header className={s.head}>
        <span className={s.ava}>
          <span className="mask" style={{ ["--m" as string]: "url(/brand/ladybug.svg)", width: 20, height: 24, color: "var(--burgundy)" }} />
        </span>
        <span>
          <b>{AUTHOR.name}</b>
          <small>
            <i className={s.dot} /> {AUTHOR.status}
          </small>
        </span>
        <button className={s.close} onClick={onClose} aria-label="Закрыть чат">
          ×
        </button>
      </header>
      <div ref={list} className={s.list}>
        {msgs.map((m) => (
          <p key={m.k} className={s.msg} data-from={m.from}>
            {m.text}
          </p>
        ))}
        {typing && (
          <p className={`${s.msg} ${s.typing}`} data-from="author" aria-label="печатает">
            <i />
            <i />
            <i />
          </p>
        )}
      </div>
      <div className={s.chips}>
        {FAQ.map((f, i) =>
          asked.has(i) ? null : (
            <button key={f.q} className={s.chip} onClick={() => ask(i)}>
              {f.q}
            </button>
          ),
        )}
        {asked.size === FAQ.length && (
          <Link href="/contacts" className={s.chip}>
            Написать автору лично →
          </Link>
        )}
      </div>
      <form className={s.form} onSubmit={send}>
        <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Свой вопрос…" maxLength={300} aria-label="Ваш вопрос" />
        <button aria-label="Отправить">↑</button>
      </form>
    </div>
  );
}
