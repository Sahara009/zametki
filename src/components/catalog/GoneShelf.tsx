import Link from "next/link";
import { GONE, type NotebookConfig } from "@/lib/data";
import Notebook from "../notebook/Notebook";
import s from "./GoneShelf.module.css";

/**
 * «Уже улетели» — то, что разошлось в сторис. Каждая карточка — полароид со штампом,
 * а «Хочу такой же» открывает конструктор с той же сборкой (её можно поменять).
 */
const toConstructor = (c: NotebookConfig) => `/constructor?cfg=${encodeURIComponent(JSON.stringify(c))}`;

export default function GoneShelf() {
  if (!GONE.length) return null;
  return (
    <section id="uleteli" className={s.shelf} aria-labelledby="gone-title">
      <header className={s.head}>
        <p className="eyebrow">из сторис</p>
        <h2 id="gone-title" className={s.title}>
          Уже улетели
        </h2>
        <p className={s.lead}>Эти разлетелись за минуты. Понравился — соберём такой же, а в конструкторе можно поменять что угодно.</p>
      </header>
      <ul className={s.grid}>
        {GONE.map((g, i) => (
          <li key={g.id} className={s.card} style={{ ["--r" as string]: `${[-2.2, 1.6, -1, 2.4, -1.8, 1][i % 6]}deg` }}>
            <div className={s.photo}>
              {g.photo ? (
                <img src={g.photo} alt={g.name} loading="lazy" />
              ) : (
                <div className={s.nb}>
                  <Notebook config={g.config} />
                </div>
              )}
              <span className={s.stamp} aria-hidden>
                улетел
              </span>
            </div>
            <div className={s.meta}>
              <b>{g.name}</b>
              <span className="hand">{g.when}</span>
            </div>
            <Link href={toConstructor(g.config)} className={`btn btn--burgundy ${s.btn}`}>
              Хочу такой же
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
