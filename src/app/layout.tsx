import type { Metadata, Viewport } from "next";
import { Caveat, PT_Serif, Nunito } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Preloader from "@/components/Preloader";
import Reveals from "@/components/Reveals";
import DesignPicker from "@/components/cursor/DesignPicker";
import CookieNote from "@/components/CookieNote";
import { prefsBootScript } from "@/lib/prefs-boot";
import { NOINDEX, OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL, ldJson, organizationLd } from "@/lib/seo";

const caveat = Caveat({ subsets: ["latin", "cyrillic"], variable: "--font-caveat", display: "swap" });
// запасные гарнитуры — пока в /public/fonts нет файлов Wremena и Guidy
const serif = PT_Serif({ subsets: ["latin", "cyrillic"], weight: ["400", "700"], variable: "--font-serif-fallback", display: "swap" });
const sans = Nunito({ subsets: ["latin", "cyrillic"], variable: "--font-sans-fallback", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "zametki.journal — кожаные блокноты ручной работы",
    template: "%s · zametki.journal",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "кожаный блокнот",
    "блокнот ручной работы",
    "кожаный ежедневник",
    "блокнот из кожи на заказ",
    "блокнот с шармами",
    "тревел-бук",
    "подарок блокнот",
    "zametki.journal",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  alternates: { canonical: "/" },
  icons: { icon: "/brand/favicon.svg", apple: "/brand/favicon.svg" },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "/",
    siteName: SITE_NAME,
    title: "zametki.journal — кожаные блокноты ручной работы",
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  robots: NOINDEX
    ? { index: false, follow: false }
    : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  formatDetection: { telephone: false, email: false, address: false },
  // коды подтверждения из Яндекс Вебмастера и Google Search Console — через переменные окружения
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION } : {}),
    ...(process.env.NEXT_PUBLIC_YANDEX_VERIFICATION ? { yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION } : {}),
  },
};

export const viewport: Viewport = {
  themeColor: "#1d1d1b",
  width: "device-width",
  initialScale: 1,
};

// Решаем до первой отрисовки, показывать ли прелоадер (один раз за сессию).
const bootScript = `try{if(sessionStorage.getItem('zj-opened')||matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.opened='1'}else{document.documentElement.dataset.loading='1'}}catch(e){document.documentElement.dataset.opened='1'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${caveat.variable} ${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript + prefsBootScript }} />
        <noscript>
          <style>{`#zj-preloader{display:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(organizationLd())} />
        <Preloader />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Reveals />
        <DesignPicker />
        <CookieNote />
      </body>
    </html>
  );
}
