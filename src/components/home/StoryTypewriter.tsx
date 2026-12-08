"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import s from "./StoryTypewriter.module.css";

/**
 * «Печатная машинка»: когда секцию доскроллили, текст набирается буква за буквой.
 *
 * Вёрстка не прыгает: весь текст лежит на месте с самого начала, просто ненапечатанная часть
 * невидима (visibility: hidden) — строки и переносы уже такие, какими будут в конце.
 * Каждая новая буква «ударяет» по бумаге: появляется чуть темнее и с микросдвигом вниз.
 * Ритм живой: случайный разброс между ударами, паузы после запятых и точек, заголовок
 * печатается медленнее абзацев. По клику на текст — допечатать сразу.
 * Для скринридеров текст целиком лежит в скрытом дубле; «уменьшить движение» — без анимации.
 */

export interface TypeLine {
  text: string;
  className?: string;
  as?: "h2" | "p";
  /** мс на символ (среднее) */
  speed?: number;
}

type Slot = { done: HTMLSpanElement; hit: HTMLSpanElement; rest: HTMLSpanElement; line: TypeLine; host: HTMLElement };

export default function StoryTypewriter({ lines, children }: { lines: TypeLine[]; children?: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const slots: Slot[] = [...el.querySelectorAll<HTMLElement>("[data-tw]")].map((host, i) => ({
      host,
      done: host.querySelector("[data-done]")!,
      hit: host.querySelector("[data-hit]")!,
      rest: host.querySelector("[data-rest]")!,
      line: lines[i],
    }));

    const finish = () => {
      slots.forEach((sl) => {
        sl.done.textContent = sl.line.text;
        sl.hit.textContent = "";
        sl.rest.textContent = "";
        sl.host.dataset.state = "done";
      });
      el.dataset.state = "done";
    };

    if (prefersReducedMotion()) {
      finish();
      return;
    }

    let timer = 0;
    let started = false;
    let li = 0;
    let ci = 0;

    const step = () => {
      const sl = slots[li];
      if (!sl) {
        el.dataset.state = "done";
        return;
      }
      const t = sl.line.text;
      sl.host.dataset.state = "typing";
      ci++;
      sl.done.textContent = t.slice(0, ci - 1);
      sl.hit.textContent = t[ci - 1] ?? "";
      sl.rest.textContent = t.slice(ci);
      // перезапуск «удара» буквы
      sl.hit.classList.remove(s.strike);
      void sl.hit.offsetWidth;
      sl.hit.classList.add(s.strike);

      const ch = t[ci - 1];
      const base = sl.line.speed ?? 26;
      let wait = base * (0.55 + Math.random() * 0.9);
      if (ch === ",") wait += 45;
      else if (ch === "." || ch === "!" || ch === "?" || ch === "…") wait += 110;
      else if (ch === " ") wait *= 0.6;

      if (ci >= t.length) {
        sl.done.textContent = t;
        sl.hit.textContent = "";
        sl.host.dataset.state = "done";
        li++;
        ci = 0;
        wait = 220; // перевод каретки
      }
      timer = window.setTimeout(step, wait);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started) {
          started = true;
          el.dataset.state = "typing";
          timer = window.setTimeout(step, 250);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);

    const skip = () => {
      if (el.dataset.state !== "typing") return;
      clearTimeout(timer);
      finish();
    };
    el.addEventListener("click", skip);
    return () => {
      clearTimeout(timer);
      io.disconnect();
      el.removeEventListener("click", skip);
    };
  }, [lines]);

  return (
    <div ref={root} className={s.tw} data-state="idle" data-no-reveal>
      <div className="visually-hidden">
        {lines.map((l, i) => (
          <p key={i}>{l.text}</p>
        ))}
      </div>
      {lines.map((l, i) => {
        const Tag = l.as ?? "p";
        return (
          <Tag key={i} className={`${l.className ?? ""} ${s.line}`} data-tw data-state="idle" aria-hidden>
            <span data-done />
            <span data-hit />
            <span className={s.caret} />
            <span data-rest className={s.rest}>
              {l.text}
            </span>
          </Tag>
        );
      })}
      <div className={s.after}>{children}</div>
    </div>
  );
}
