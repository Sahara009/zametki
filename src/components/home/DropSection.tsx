import Countdown from "@/components/Countdown";
import ContactForm from "@/components/ContactForm";
import ProductCard from "@/components/catalog/ProductCard";
import Notebook from "@/components/notebook/Notebook";
import { DROP, PRODUCTS } from "@/lib/data";
import s from "./Drop.module.css";

/**
 * Дроп — секция на главной (бывшая страница /drop).
 * До даты: огромная дата от руки, счётчик на бумажных бирках, «спрятанные» блокноты
 * под калькой и форма «напомнить». После даты — обычные карточки товаров дропа.
 */
export default function DropSection() {
  const items = PRODUCTS.filter((p) => p.drop);
  const live = new Date(DROP.date).getTime() <= Date.now();

  return (
    <section id="drop" className={`section ${s.drop}`} aria-labelledby="drop-title">
      <div className={s.script} aria-hidden />
      <div className={s.ticker} aria-hidden>
        <div>
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>
              {Array.from({ length: 8 }).map((__, i) => (
                <span key={i}>
                  {DROP.title.toLowerCase()} <i>✦</i> {DROP.label} <i>✦</i> маленькая партия <i>✦</i>{" "}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className={`container ${s.inner}`}>
        <div className={s.left} data-reveal>
          <p className="eyebrow">{DROP.title}</p>
          <h2 id="drop-title" className={`hand ${s.date}`}>
            {DROP.label}
          </h2>
          <p className={s.lead}>Небольшая партия блокнотов в новых фактурах и цветах. Когда закончатся — повторять не будем.</p>
          {!live && (
            <>
              <div className={s.count} aria-label="До открытия дропа">
                <Countdown to={DROP.date} variant="tags" />
              </div>
              <div className={s.form}>
                <p className={`hand ${s.formNote}`}>напомнить за день до открытия ↓</p>
                <ContactForm kind="drop" />
              </div>
            </>
          )}
        </div>

        <div className={s.right}>
          {live ? (
            <div className={s.grid}>
              {items.map((p, i) => (
                <ProductCard key={p.slug} p={p} i={i} />
              ))}
            </div>
          ) : (
            <div className={s.peek}>
              {items.slice(0, 3).map((p, i) => (
                <div key={p.slug} className={s.hidden} data-reveal style={{ ["--d" as string]: `${0.1 + i * 0.1}s`, ["--r" as string]: `${[-7, 4, -2][i]}deg` }}>
                  <div className={s.nb}>
                    <Notebook config={p.config} />
                  </div>
                  <span className={s.tracing} aria-hidden />
                  <span className={`hand ${s.shh}`}>тсс… {String(i + 1).padStart(2, "0")}</span>
                </div>
              ))}
              {Array.from({ length: Math.max(0, 3 - items.length) }, (_, i) => (
                <div key={`q${i}`} className={`${s.hidden} ${s.mystery}`} data-reveal style={{ ["--d" as string]: `${0.1 + (items.length + i) * 0.1}s`, ["--r" as string]: `${[-7, 4, -2][items.length + i]}deg` }}>
                  <span className={s.q} aria-hidden>?</span>
                  <span className={`hand ${s.shh}`}>и ещё секрет</span>
                </div>
              ))}
              <span className={s.sticker} aria-hidden>
                скоро
                <br />
                <b>{DROP.label}</b>
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
