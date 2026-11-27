"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Ladybug from "./Ladybug";
import TornEdge from "./paper/TornEdge";
import { cartCount, useCart } from "@/lib/store";
import { prefersReducedMotion } from "@/lib/motion";
import { THEME_KEY, type Theme } from "@/lib/prefs-boot";
import s from "./Header.module.css";

const NAV = [
  { href: "/catalog", label: "Каталог" },
  { href: "/constructor", label: "Конструктор" },
  { href: "/#drop", label: "Дроп" },
  { href: "/about", label: "О нас" },
  { href: "/contacts", label: "Контакты" },
];

/**
 * Классическая шапка: логотип слева, меню по центру, тема и корзина справа.
 * Прозрачная наверху страницы; при прокрутке становится листом бумаги
 * с оторванным нижним краем. Не прячется никогда.
 */
export default function Header() {
  const path = usePathname();
  const items = useCart();
  const count = cartCount(items);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [theme, setTheme] = useState<Theme>("dark");
  const burger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => setTheme((document.documentElement.dataset.theme as Theme) || "dark"), []);

  useEffect(() => {
    // шапка всегда на месте; после прокрутки — с фоном и рваным краем
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onAdd = () => setBump((b) => b + 1);
    window.addEventListener("zj:cart-add", onAdd);
    return () => window.removeEventListener("zj:cart-add", onAdd);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-menu", open);
  }, [open]);

  // мобильное меню раскрывается кругом от бургера
  const toggleMenu = () => {
    const b = burger.current?.getBoundingClientRect();
    if (b && menu.current) {
      menu.current.style.setProperty("--cx", `${b.left + b.width / 2}px`);
      menu.current.style.setProperty("--cy", `${b.top + b.height / 2}px`);
    }
    setOpen((o) => !o);
  };

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const r = e.currentTarget.getBoundingClientRect();
    const html = document.documentElement;
    html.style.setProperty("--vt-x", `${r.left + r.width / 2}px`);
    html.style.setProperty("--vt-y", `${r.top + r.height / 2}px`);
    const apply = () => {
      html.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      setTheme(next);
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !prefersReducedMotion()) doc.startViewTransition(apply);
    else apply();
  };


  return (
    <header className={s.header} data-solid={solid && !open ? "1" : "0"} data-open={open ? "1" : "0"}>
      {/* низ шапки — оторванный край листа (виден, когда у шапки есть фон) */}
      <div className={s.tear} aria-hidden>
        <div className={s.tearEdge}>
          <TornEdge seed={77} side="bottom" />
        </div>
      </div>
      <div className={`container ${s.bar}`}>
        <Link href="/" className={s.logo} aria-label="zametki.journal — на главную">
          <span data-logo-bug className={s.mark}>
            <Ladybug className={s.bug} />
          </span>
          <span className={`mask ${s.word}`} style={{ ["--m" as string]: "url(/brand/wordmark.svg)" }} />
        </Link>

        <nav className={s.nav} aria-label="Основное меню">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`${s.link} wavy`} data-active={path.startsWith(n.href) ? "1" : "0"}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className={s.actions}>
          <button className={s.theme} onClick={toggleTheme} aria-label={theme === "dark" ? "Светлая тема" : "Тёмная тема"} data-theme={theme}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
              <circle className={s.sun} cx="12" cy="12" r="5" />
              <g className={s.rays}>
                {Array.from({ length: 8 }, (_, i) => (
                  <line key={i} x1="12" y1="2.5" x2="12" y2="5" transform={`rotate(${i * 45} 12 12)`} />
                ))}
              </g>
              <circle className={s.moonCut} cx="16.5" cy="8.5" r="5" />
            </svg>
          </button>
          <Link href="/cart" className={s.cart} aria-label={`Корзина, товаров: ${count}`}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" strokeLinejoin="round" />
              <path d="M9 10V6.5a3 3 0 0 1 6 0V10" strokeLinecap="round" />
            </svg>
            {count > 0 && (
              <span key={bump} className={s.badge}>
                {count}
              </span>
            )}
          </Link>
          <button ref={burger} className={s.burger} onClick={toggleMenu} aria-expanded={open} aria-label="Меню">
            <span />
            <span />
          </button>
        </div>

      </div>

      {/* мобильное меню: круг расправляется на весь экран, потом выезжает список */}
      <div ref={menu} className={s.menu} data-open={open ? "1" : "0"} aria-hidden={!open}>
        <nav className={s.menuNav} aria-label="Меню">
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href} className={s.menuLink} style={{ ["--i" as string]: i }} tabIndex={open ? 0 : -1}>
              <span className="wavy" data-active={path.startsWith(n.href) ? "1" : "0"}>
                {n.label}
              </span>
            </Link>
          ))}
        </nav>
        <p className={`hand ${s.menuNote}`}>хорошо, что мы это записали</p>
      </div>
    </header>
  );
}
