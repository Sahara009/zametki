"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CHARMS_PHOTOS } from "@/lib/data";
import s from "./MoreCharms.module.css";

const GROUPS = [
  { id: "metal", title: "металл" },
  { id: "stone", title: "камни · ушко серебро" },
] as const;

/**
 * «Другие шармы»: основные (актуальные) шармы надеваются в конструкторе, а все остальные —
 * одной общей фотографией, как в сторис, чтобы было видно реальный размер относительно друг друга.
 * Покупатель пишет словами, какие хочет; это уходит в заказ, Настя уточняет при подтверждении.
 */
export default function MoreCharms({ note, onChange }: { note: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(note);
  const [zoom, setZoom] = useState<number | null>(null);
  const dlg = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(note);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // сначала закрываем крупное фото, потом само окно
      setZoom((z) => {
        if (z === null) setOpen(false);
        return null;
      });
    };
    window.addEventListener("keydown", esc);
    dlg.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus({ preventScroll: true });
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = () => {
    onChange(draft.trim());
    setOpen(false);
  };

  return (
    <>
      <button type="button" className={s.more} onClick={() => setOpen(true)}>
        <span>другие шармы</span>
        <small>{note ? `выбрано: «${note.length > 32 ? note.slice(0, 32) + "…" : note}»` : "смотреть фото всех шармов →"}</small>
      </button>

      {/* окно — в body: у конструктора свои слои, внутри них оно оказалось бы под шапкой и плашкой cookie */}
      {open &&
        createPortal(
        <div className={s.modal} role="dialog" aria-modal="true" aria-labelledby="more-charms-title">
          <div className={s.backdrop} onClick={() => setOpen(false)} />
          <div ref={dlg} className={s.sheet}>
            <button className={s.close} onClick={() => setOpen(false)} aria-label="Закрыть">
              ×
            </button>
            <p className="eyebrow">все шармы</p>
            <h3 id="more-charms-title" className={s.title}>
              Выберите с фото
            </h3>
            <p className={s.lead}>Все шармы мастерской. Нажмите на фото, чтобы рассмотреть, и напишите номер фото и какой шарм хотите.</p>

            {GROUPS.map((g) => (
              <section key={g.id} className={s.group}>
                <h4 className={`hand ${s.groupTitle}`}>{g.title}</h4>
                <div className={s.photos}>
                  {CHARMS_PHOTOS.map((ph, i) =>
                    ph.group !== g.id ? null : (
                      <button key={ph.src} type="button" className={s.photo} onClick={() => setZoom(i)} title="Открыть крупнее">
                        <img src={ph.src} alt={`Шармы: ${ph.title}`} loading="lazy" />
                        <span className={s.num}>{i + 1}</span>
                        <span className={s.cap}>
                          <b>{ph.title}</b>
                          {ph.note && <small>{ph.note}</small>}
                        </span>
                      </button>
                    ),
                  )}
                </div>
              </section>
            ))}

            <label className={s.label} htmlFor="more-charms-note">
              Какие хотите? Опишите словами
            </label>
            <textarea
              id="more-charms-note"
              className={s.note}
              rows={3}
              maxLength={300}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="например: фото 2 — звёздочка из первого ряда; фото 10 — голубое сердце"
            />
            <p className={`hand ${s.hint}`}>мы свяжемся по заказу, всё уточним и согласуем цену ♡</p>
            <div className={s.actions}>
              <button className="btn btn--burgundy" onClick={save}>
                {draft.trim() ? "Добавить к заказу" : "Готово"}
              </button>
              {note && (
                <button
                  className={s.clear}
                  onClick={() => {
                    setDraft("");
                    onChange("");
                    setOpen(false);
                  }}
                >
                  убрать
                </button>
              )}
            </div>
          </div>

            {zoom !== null && (
              <div className={s.zoom} onClick={() => setZoom(null)}>
                <figure onClick={(e) => e.stopPropagation()}>
                  <img src={CHARMS_PHOTOS[zoom].src} alt={`Шармы: ${CHARMS_PHOTOS[zoom].title}`} />
                  <figcaption>
                    <b>
                      {zoom + 1}. {CHARMS_PHOTOS[zoom].title}
                    </b>
                    {CHARMS_PHOTOS[zoom].note && <small> · {CHARMS_PHOTOS[zoom].note}</small>}
                  </figcaption>
                </figure>
                <button
                  className={`${s.nav} ${s.prev}`}
                  aria-label="Предыдущее фото"
                  onClick={(e) => {
                    e.stopPropagation();
                    setZoom((zoom + CHARMS_PHOTOS.length - 1) % CHARMS_PHOTOS.length);
                  }}
                >
                  ‹
                </button>
                <button
                  className={`${s.nav} ${s.next}`}
                  aria-label="Следующее фото"
                  onClick={(e) => {
                    e.stopPropagation();
                    setZoom((zoom + 1) % CHARMS_PHOTOS.length);
                  }}
                >
                  ›
                </button>
                <button className={s.zoomClose} onClick={() => setZoom(null)} aria-label="Закрыть фото">
                  ×
                </button>
              </div>
            )}
        </div>,
          document.body,
        )}
    </>
  );
}
