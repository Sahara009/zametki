import Link from "next/link";
import { DROP } from "@/lib/data";
import Countdown from "../Countdown";
import TornEdge from "../paper/TornEdge";
import ScrollVar from "../ScrollVar";
import s from "./Leaves.module.css";

/**
 * «Выберите свою страницу» — по референсу открытки на кружевном платке:
 * розовый лист секции, сверху слева подпись в скобках и курсивный текст,
 * справа старинный кружевной платок, на нём вразброс лежат три листика поменьше.
 */
export default function Leaves() {
  return (
    <section id="leaves" className={`section ${s.section}`}>
      <TornEdge seed={3} color="var(--pink)" core="rgba(255,240,242,.9)" />
      <div className={`container ${s.layout}`}>
        <header className={s.head} data-reveal>
          <p className={s.label}>(с чего начнём)</p>
          <h2 className={s.title2}>Выберите свою страницу</h2>
          <p className={s.quote}>
            «Соберите блокнот под себя, закажите понравившуюся модель или дождитесь дропа — каждая история начинается с чистого листа.
            А дальше — кожа, шнур, шармы и ваши записи.»
          </p>
        </header>

        <div className={s.table}>
          {/* --q: листики «разъезжаются» из стопки, когда секция доходит до центра экрана */}
          <ScrollVar />
          <img src="/images/lace.webp" alt="" className={s.lace} aria-hidden loading="lazy" decoding="async" />
        <div className={s.grid}>
          <div className={s.wrap} style={{ ["--rot" as string]: "-7deg", ["--d" as string]: "0s" }} data-pos="a" data-reveal>
            <span className={s.tape} style={{ ["--tr" as string]: "-8deg" }} />
            <Link href="/constructor" className={s.leaf} data-variant="lined">
            <span className={s.num}>01</span>
            <span className={`mask ${s.art}`} style={{ ["--m" as string]: "url(/brand/ill-ring.svg)" }} />
            <h3 className={s.title}>Заказать свой блокнот</h3>
            <p className={`hand ${s.note}`}>кожа, цвет, бумага, шармы — всё по-твоему</p>
            <span className={s.more}>в конструктор →</span>
          </Link>
          </div>

          <div className={s.wrap} style={{ ["--rot" as string]: "6deg", ["--d" as string]: "0.1s" }} data-pos="b" data-reveal>
            <span className={s.clip} />
            <Link href="/catalog" className={s.leaf} data-variant="dots">
            <span className={s.num}>02</span>
            <span className={`mask ${s.art} ${s.artWide}`} style={{ ["--m" as string]: "url(/brand/ill-writer.svg)" }} />
            <h3 className={s.title}>Модели</h3>
            <p className={`hand ${s.note}`}>понравился образец — сошьём точно такой же для вас</p>
            <span className={s.more}>смотреть →</span>
          </Link>
          </div>

          <div className={s.wrap} style={{ ["--rot" as string]: "-2deg", ["--d" as string]: "0.2s" }} data-pos="c" data-reveal>
            <span className={s.tape} style={{ ["--tr" as string]: "6deg" }} />
            <Link href="#drop" className={s.leaf} data-variant="pink">
            <span className={s.num}>03</span>
            <span className={`hand ${s.date}`}>{DROP.label}</span>
            <h3 className={s.title}>Дроп</h3>
            <p className={`hand ${s.note}`}>
              до открытия: <Countdown to={DROP.date} />
            </p>
            <span className={s.more}>что будет →</span>
          </Link>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
