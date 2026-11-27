import Link from "next/link";
import { SITE } from "@/lib/site";
import s from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={s.footer}>
      <div className={`container ${s.inner}`}>
        <div className={s.brand}>
          <span className={`mask ${s.logo}`} style={{ ["--m" as string]: "url(/brand/logo-full.svg)" }} aria-label="zametki.journal" role="img" />
          <p className="hand">Хорошо, что мы это записали</p>
        </div>

        <nav className={s.cols} aria-label="Нижнее меню">
          <div>
            <p className="eyebrow">Магазин</p>
            <Link className="wavy" href="/catalog">Каталог</Link>
            <Link className="wavy" href="/catalog#uleteli">Уже улетели</Link>
            <Link className="wavy" href="/#drop">Дроп</Link>
            <Link className="wavy" href="/constructor">Конструктор</Link>
          </div>
          <div>
            <p className="eyebrow">Мы</p>
            <Link className="wavy" href="/about">О нас</Link>
            <Link className="wavy" href="/contacts">Контакты</Link>
            <Link className="wavy" href="/cart">Корзина</Link>
          </div>
          <div>
            <p className="eyebrow">Соцсети</p>
            {SITE.socials.map((x) => (
              <a key={x.label} className="wavy" href={x.href} target="_blank" rel="noreferrer">
                {x.label}
              </a>
            ))}
          </div>
        </nav>

        <div className={s.bottom}>
          <span className="tag">
            made to be carried
            <br />
            made to be kept
          </span>
          <span>© {new Date().getFullYear()} zametki.journal</span>
          <span className={s.credit}>
            сайт сшит вручную —{" "}
            {SITE.credit.href ? (
              <a className="wavy" href={SITE.credit.href} target="_blank" rel="noreferrer">
                made by {SITE.credit.name}
              </a>
            ) : (
              <b>made by {SITE.credit.name}</b>
            )}
            <span className={s.paw} aria-hidden>
              🐾
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}
