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

const caveat = Caveat({ subsets: ["latin", "cyrillic"], variable: "--font-caveat", display: "swap" });
// запасные гарнитуры — пока в /public/fonts нет файлов Wremena и Guidy
const serif = PT_Serif({ subsets: ["latin", "cyrillic"], weight: ["400", "700"], variable: "--font-serif-fallback", display: "swap" });
const sans = Nunito({ subsets: ["latin", "cyrillic"], variable: "--font-sans-fallback", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "zametki.journal — кожаные блокноты ручной работы",
    template: "%s · zametki.journal",
  },
  description:
    "Кожаные блокноты ручной работы: необычные фактуры, шармы на выбор и конструктор, в котором вы собираете свой блокнот.",
  icons: { icon: "/brand/favicon.svg" },
  openGraph: { images: ["/images/box-photo.webp"] },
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
