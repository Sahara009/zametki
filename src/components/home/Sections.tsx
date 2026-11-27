import Link from "next/link";
import { COLORS, LEATHERS, PRODUCTS } from "@/lib/data";
import ProductCard from "../catalog/ProductCard";
import Notebook from "../notebook/Notebook";
import TornEdge from "../paper/TornEdge";
import s from "./Sections.module.css";

export function Featured() {
  const list = PRODUCTS.filter((p) => !p.drop).slice(0, 4);
  return (
    <section className={s.featured}>
      <TornEdge seed={11} color="var(--burgundy)" core="rgba(250,250,212,.85)" />
      <div className="container">
        {/* лист, вырванный из блокнота на пружине: дырочки сверху */}
        <div className={s.sheet} data-reveal>
          <header className={s.sheetHead}>
            <p className="eyebrow">модели</p>
            <h2 className="h2">Сошьём такой же</h2>
          </header>
          <div className={s.grid}>
            {list.map((p, i) => (
              <ProductCard key={p.slug} p={p} i={i} />
            ))}
          </div>
          <div className={s.sheetFoot}>
            <Link href="/catalog" className="btn btn--burgundy">
              Все модели
            </Link>
            <Link href="/catalog#uleteli" className={`hand ${s.goneLink}`}>
              а вот что уже улетело из сторис →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const SWATCH_COLORS = ["burgundy", "olive", "black", "pink", "cognac"];

export function Materials() {
  return (
    <section className={`section paper-grain ${s.materials}`} style={{ ["--grain-blend" as string]: "multiply", ["--grain-img" as string]: "url(/textures/paper-light.png)" }}>
      <div className="container">
        <header className={s.head} data-reveal>
          <div>
            <p className="eyebrow">материалы</p>
            <h2 className="h2">Кожа с характером</h2>
          </div>
          <p className="lead">Пять фактур — от гладкой, которая темнеет в руках, до тиснения из нашего собственного паттерна.</p>
        </header>
        <div className={s.swatches}>
          {LEATHERS.map((l, i) => {
            const color = COLORS.find((c) => c.id === SWATCH_COLORS[i])!.id;
            return (
              <Link
                href={`/constructor?leather=${l.id}&color=${color}`}
                key={l.id}
                className={s.swatch}
                data-reveal
                style={{ ["--d" as string]: `${i * 0.06}s` }}
              >
                <div className={s.swatchNb}>
                  <Notebook config={{ format: "a6", leather: l.id, color, paper: "dot", cord: "", initials: "", charms: [] }} />
                </div>
                <h3 className="h3">{l.name}</h3>
                <p>{l.note}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Packaging() {
  return (
    <section className={`section ${s.pack}`}>
      <div className={`container ${s.packGrid}`}>
        <div data-reveal>
          <p className="eyebrow">упаковка</p>
          <h2 className="h2">Открывать — тоже часть истории</h2>
          <p className="lead">
            Каждый блокнот приезжает в коробке с нашей иллюстрацией, открыткой и наклейками. Есть загадочная лесная
            и светлая — в двух цветах: оливковом и розовом.
          </p>
          <span className="tag" style={{ marginTop: 24 }}>
            made to be carried
            <br />
            made to be kept
          </span>
        </div>
        {/* две коробки: переключатель без JS (радио + :checked) */}
        <div className={s.boxes} data-reveal style={{ ["--d" as string]: "0.1s" }}>
          <input type="radio" name="zj-box" id="zj-box-a" className={s.boxRadio} defaultChecked />
          <input type="radio" name="zj-box" id="zj-box-b" className={s.boxRadio} />
          <input type="radio" name="zj-box" id="zj-box-c" className={s.boxRadio} />
          <div className={s.boxStage}>
            <img src="/images/box-photo.webp" alt="Коробка zametki.journal с лесной иллюстрацией" className={`${s.boxImg} ${s.boxMain}`} loading="lazy" />
            <img src="/images/box-olive.webp" alt="Оливковая коробка zametki.journal, открытая, с открыткой внутри" className={s.boxImg} loading="lazy" />
            <img src="/images/box-pink.webp" alt="Розовая коробка zametki.journal, открытая, с открыткой внутри" className={s.boxImg} loading="lazy" />
          </div>
          <div className={s.boxTabs}>
            <label htmlFor="zj-box-a">лесная</label>
            <label htmlFor="zj-box-b">оливковая</label>
            <label htmlFor="zj-box-c">розовая</label>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AboutTeaser() {
  return (
    <section className={`section paper-grain ${s.about}`}>
      <TornEdge seed={5} color="var(--bg)" />
      <div className={`container ${s.aboutGrid}`}>
        <span className={`mask ${s.princess}`} style={{ ["--m" as string]: "url(/brand/ill-princess.svg)" }} aria-hidden data-reveal />
        <div data-reveal style={{ ["--d" as string]: "0.1s" }}>
          <h2 className="h2 serif caps">У всего своя история</h2>
          <p className="lead">
            Иногда самые интересные дни начинаются совершенно обычно. Выходишь за кофе, сворачиваешь не туда, находишь что-то красивое по
            дороге. А потом почему-то вспоминаешь именно этот день.
          </p>
          <p className="lead">
            Мы любим спонтанные планы, странные находки и фотографии, на которых всё немного смазано. Любим сохранять билеты, оставлять
            записки и спустя время случайно на них натыкаться.
          </p>
          <p className={`hand ${s.sign}`}>Хорошо, что мы это записали</p>
          <Link href="/about" className="btn">
            О нас
          </Link>
        </div>
      </div>
    </section>
  );
}
