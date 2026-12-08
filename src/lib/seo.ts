import type { Metadata } from "next";
import { SITE } from "./site";

/**
 * Базовое SEO. Адрес сайта задаётся переменной окружения NEXT_PUBLIC_SITE_URL
 * (на хостинге: NEXT_PUBLIC_SITE_URL=https://ваш-домен.ru). Пока домена нет — стоит заглушка.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  // на Vercel адрес проекта подставляется сам (например, zametki.vercel.app)
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  "https://zametki-journal.ru"
).replace(/\/$/, "");
export const SITE_NAME = "zametki.journal";
export const SITE_DESCRIPTION =
  "Кожаные блокноты ручной работы: необычные фактуры кожи, шармы на выбор, кармашки и конструктор, в котором вы собираете свой блокнот. Шьём под заказ и бережно упаковываем в подарочную коробку.";
/** демо-показ (например, на vercel.app): NEXT_PUBLIC_NOINDEX=1 закрывает сайт от поисковиков */
export const NOINDEX = process.env.NEXT_PUBLIC_NOINDEX === "1";
export const OG_IMAGE = { url: "/images/og.jpg", width: 1200, height: 630, alt: "zametki.journal — кожаные блокноты ручной работы" };

/** метаданные страницы: заголовок, описание, канонический адрес и превью для соцсетей */
export function pageMeta(opts: { title?: string; description?: string; path: string; noindex?: boolean }): Metadata {
  const description = opts.description ?? SITE_DESCRIPTION;
  const title = opts.title ? `${opts.title} · ${SITE_NAME}` : `${SITE_NAME} — кожаные блокноты ручной работы`;
  return {
    ...(opts.title ? { title: opts.title } : {}),
    description,
    alternates: { canonical: opts.path },
    openGraph: { title, description, url: opts.path, siteName: SITE_NAME, locale: "ru_RU", type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
    ...(opts.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** разметка организации/магазина для поисковиков (JSON-LD) */
export function organizationLd() {
  const sameAs = SITE.socials.map((s) => s.href).filter((h) => !h.includes("your_handle"));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Store",
        "@id": `${SITE_URL}/#store`,
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        image: `${SITE_URL}${OG_IMAGE.url}`,
        logo: `${SITE_URL}/brand/favicon.svg`,
        email: SITE.email.includes("example.com") ? undefined : SITE.email,
        address: { "@type": "PostalAddress", addressLocality: SITE.city, addressCountry: "RU" },
        currenciesAccepted: "RUB",
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        inLanguage: "ru-RU",
        publisher: { "@id": `${SITE_URL}/#store` },
      },
    ],
  };
}

/** <script type="application/ld+json"> — безопасно экранируем «<» */
export const ldJson = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
