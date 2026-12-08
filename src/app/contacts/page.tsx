import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import ContactPostcard from "@/components/ContactPostcard";
import { SITE } from "@/lib/site";
import s from "./contacts.module.css";

export const metadata: Metadata = pageMeta({
  title: "Контакты",
  description: "Напишите нам: вопрос про кожу, идея для особенного блокнота или подарок к дате — ответим и поможем собрать.",
  path: "/contacts",
});

export default function ContactsPage() {
  return (
    <div className={`container pat pat--bugs ${s.page}`}>
      <header className={s.head}>
        <p className="eyebrow">контакты</p>
        <h1 className={s.title}>Напишите нам</h1>
        <p className={s.lead}>Вопрос про кожу, идея для особенного блокнота, подарок к дате — подпишите открытку, ответим и поможем собрать.</p>
      </header>

      <div data-reveal style={{ ["--d" as string]: "0.1s" }}>
        <ContactPostcard />
      </div>

      <ul className={s.links}>
        <li>
          <span>Почта</span>
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
        </li>
        {SITE.socials.map((x) => (
          <li key={x.label}>
            <span>{x.label}</span>
            <a href={x.href} target="_blank" rel="noreferrer">
              {x.href.replace(/^https?:\/\//, "")}
            </a>
          </li>
        ))}
        <li>
          <span>Мастерская</span>
          <span>{SITE.city}</span>
        </li>
      </ul>
    </div>
  );
}
