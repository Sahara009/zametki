import Link from "next/link";
import { DROP } from "@/lib/data";
import Countdown from "../Countdown";
import TornEdge from "../paper/TornEdge";
import s from "./Leaves.module.css";

/** Три вырванных листа: «Свой блокнот», «Модели», «Дроп». */
export default function Leaves() {
  return (
    <section id="leaves" className={`section ${s.section}`}>
      <TornEdge seed={3} color="var(--bg)" />
      <div className="container">
        <header className={s.head} data-reveal>
          <p className="eyebrow">с чего начнём</p>
          <h2 className="h2">Выберите свою страницу</h2>
        </header>

        <div className={s.grid}>
          <div className={s.wrap} style={{ ["--rot" as string]: "-3.2deg", ["--d" as string]: "0s" }} data-reveal>
            <span className={s.tape} style={{ ["--tr" as string]: "-8deg" }} />
            <Link href="/constructor" className={s.leaf} data-variant="lined">
            <span className={s.num}>01</span>
            <span className={`mask ${s.art}`} style={{ ["--m" as string]: "url(/brand/ill-ring.svg)" }} />
            <h3 className={s.title}>Заказать свой блокнот</h3>
            <p className={`hand ${s.note}`}>кожа, цвет, бумага, шармы — всё по-твоему</p>
            <span className={s.more}>в конструктор →</span>
          </Link>
          </div>

          <div className={s.wrap} style={{ ["--rot" as string]: "1.8deg", ["--d" as string]: "0.08s" }} data-reveal>
            <span className={s.clip} />
            <Link href="/catalog" className={s.leaf} data-variant="dots">
            <span className={s.num}>02</span>
            <span className={`mask ${s.art} ${s.artWide}`} style={{ ["--m" as string]: "url(/brand/ill-writer.svg)" }} />
            <h3 className={s.title}>Модели</h3>
            <p className={`hand ${s.note}`}>понравился образец — сошьём точно такой же для вас</p>
            <span className={s.more}>смотреть →</span>
          </Link>
          </div>

          <div className={s.wrap} style={{ ["--rot" as string]: "-1.2deg", ["--d" as string]: "0.16s" }} data-reveal>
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
    </section>
  );
}
