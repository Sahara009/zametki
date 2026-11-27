import type { Metadata } from "next";
import Link from "next/link";
import s from "./about.module.css";

export const metadata: Metadata = { title: "О нас" };

const STEPS = [
  { n: "01", t: "Выбираем кожу", d: "Трогаем, гнём, смотрим на свет. Берём только ту, что красиво стареет." },
  { n: "02", t: "Кроим вручную", d: "Каждую обложку — по своему лекалу, с запасом на характер кожи." },
  { n: "03", t: "Шьём и обрабатываем край", d: "Седельный шов, торцы шлифуем и полируем до гладкости." },
  { n: "04", t: "Упаковываем", d: "Коробка с иллюстрацией, открытка, наклейки — и немного волшебства." },
];

// Места под фотосет: замените src на реальные фото (public/images/team-*.webp)
const PHOTOS = [
  { cap: "мастерская", rot: -3 },
  { cap: "мы", rot: 2 },
  { cap: "кожа и нитки", rot: -1.5 },
];

export default function AboutPage() {
  return (
    <>
      <section className={`container ${s.hero}`}>
        <div>
          <p className="eyebrow">о нас</p>
          <h1 className="h1 serif caps">У всего своя история</h1>
          <p className="lead">
            Иногда самые интересные дни начинаются совершенно обычно. Выходишь за кофе, сворачиваешь не туда, находишь что-то красивое по
            дороге. А потом почему-то вспоминаешь именно этот день.
          </p>
          <p className="lead">
            Мы любим спонтанные планы, странные находки и фотографии, на которых всё немного смазано. Любим сохранять билеты, оставлять
            записки и спустя время случайно на них натыкаться. Поэтому шьём блокноты, в которых всему этому есть место.
          </p>
        </div>
        <div className={s.writerBox} aria-hidden>
          <span className={`mask ${s.writer}`} style={{ ["--m" as string]: "url(/brand/ill-writer.svg)" }} />
        </div>
      </section>

      <section className={`container ${s.photos}`}>
        {PHOTOS.map((p, i) => (
          <figure key={p.cap} className={s.photo} style={{ ["--rot" as string]: `${p.rot}deg`, ["--d" as string]: `${i * 0.08}s` }} data-reveal>
            <div className={s.frame}>
              <span className="hand">фотосет скоро</span>
            </div>
            <figcaption className="hand">{p.cap}</figcaption>
          </figure>
        ))}
      </section>

      <section className={`section pat pat--mark ${s.process}`}>
        <div className="container">
          <h2 className="h2" data-reveal>
            Как рождается блокнот
          </h2>
          <ol className={s.steps}>
            {STEPS.map((x, i) => (
              <li key={x.n} data-reveal style={{ ["--d" as string]: `${i * 0.07}s` }}>
                <span className={`hand ${s.n}`}>{x.n}</span>
                <h3 className="h3">{x.t}</h3>
                <p>{x.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={s.ctaBand}>
       <div className={`container ${s.cta}`}>
        <span className={`mask ${s.ring}`} style={{ ["--m" as string]: "url(/brand/ill-ring.svg)" }} aria-hidden />
        <p className="hand">хорошо, что мы это записали</p>
        <div className={s.ctaBtns}>
          <Link href="/constructor" className="btn btn--burgundy">
            Собрать свой
          </Link>
          <Link href="/contacts" className="btn btn--ghost">
            Написать нам
          </Link>
        </div>
       </div>
      </section>
    </>
  );
}
