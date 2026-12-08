import Link from "next/link";
import { COLORS, LEATHERS, PRODUCTS } from "@/lib/data";
import ProductCard from "../catalog/ProductCard";
import Notebook from "../notebook/Notebook";
import TornEdge from "../paper/TornEdge";
import StoryTypewriter, { type TypeLine } from "./StoryTypewriter";
import s from "./Sections.module.css";

const STORY: TypeLine[] = [
  { as: "h2", className: "h2 serif caps", text: "У всего своя история", speed: 34 },
  {
    className: "lead",
    speed: 7,
    text: "Иногда самые интересные дни начинаются совершенно обычно. Выходишь за кофе, сворачиваешь не туда, находишь что-то красивое по дороге. А потом почему-то вспоминаешь именно этот день.",
  },
  {
    className: "lead",
    speed: 7,
    text: "Мы любим спонтанные планы, странные находки и фотографии, на которых всё немного смазано. Любим сохранять билеты, оставлять записки и спустя время случайно на них натыкаться.",
  },
];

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

export function AboutTeaser() {
  return (
    <section className={`section paper-grain ${s.about}`}>
      <TornEdge seed={5} color="var(--bg)" />
      <div className={`container ${s.aboutGrid}`}>
        <span className={`mask ${s.princess}`} style={{ ["--m" as string]: "url(/brand/ill-princess.svg)" }} aria-hidden data-reveal />
        <div>
          <StoryTypewriter lines={STORY}>
            <p className={`hand ${s.sign}`}>Хорошо, что мы это записали</p>
            <Link href="/about" className="btn">
              О нас
            </Link>
          </StoryTypewriter>
        </div>
      </div>
    </section>
  );
}
