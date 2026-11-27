"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Один IntersectionObserver на весь сайт для всех [data-reveal].
 *
 * Кроме элементов, помеченных вручную, мягкое появление получают автоматически
 * заголовки, вводные абзацы, подписи-«eyebrow», кнопки, картинки и карточки во всех секциях —
 * но только те, что ниже первого экрана (то, что уже видно, не мигает) и без собственной
 * трансформации (повёрнутые бирки, наклонённые даты и т.п. не трогаем).
 */
const AUTO = [
  "main h1",
  "main h2",
  "main h3",
  "main .eyebrow",
  "main .lead",
  "main p.hand",
  "main .btn",
  "main img",
  "main figure",
  "main li",
  "main article",
].join(",");

export default function Reveals() {
  const path = usePathname();

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            (e.target as HTMLElement).dataset.reveal = "in";
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const autoTag = (root: ParentNode) => {
      const vh = window.innerHeight;
      const seen = new Map<Element, number>();
      root.querySelectorAll<HTMLElement>(AUTO).forEach((el) => {
        if (el.dataset.reveal || el.closest("[data-reveal], [data-no-reveal], header, [aria-hidden='true']")) return;
        if (el.getBoundingClientRect().top < vh) return; // уже на экране — не прячем
        const cs = getComputedStyle(el);
        if (cs.transform !== "none" || cs.position === "absolute" || cs.position === "fixed") return;
        // лёгкая «лесенка» внутри одного родителя
        const parent = el.parentElement!;
        const n = seen.get(parent) ?? 0;
        seen.set(parent, n + 1);
        el.style.setProperty("--d", `${Math.min(n, 5) * 0.07}s`);
        el.dataset.reveal = "auto";
      });
    };

    const scan = (root: ParentNode) =>
      root.querySelectorAll<HTMLElement>('[data-reveal]:not([data-reveal="in"])').forEach((el) => io.observe(el));

    const run = () => {
      autoTag(document);
      scan(document);
    };
    // после первой отрисовки страницы (и смены маршрута)
    const raf = requestAnimationFrame(() => requestAnimationFrame(run));

    const mo = new MutationObserver((list) => {
      for (const m of list)
        m.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          scan(n.parentNode ?? n);
        });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mo.disconnect();
    };
  }, [path]);
  return null;
}
