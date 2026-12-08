import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import { pageMeta } from "@/lib/seo";
import Leaves from "@/components/home/Leaves";
import Scrapbook from "@/components/home/Scrapbook";
import { AboutTeaser, Featured, Materials } from "@/components/home/Sections";
import PackagingScroll from "@/components/home/PackagingScroll";
import BunnyDivider from "@/components/home/BunnyDivider";
import Advent from "@/components/advent/Advent";
import CharmCarousel from "@/components/charms/CharmCarousel";
import DropSection from "@/components/home/DropSection";

export const metadata: Metadata = pageMeta({ path: "/" });

// дата дропа сравнивается на сервере — обновляем страницу раз в 10 минут
export const revalidate = 600;

export default function Home() {
  return (
    <>
      <Hero />
      <Leaves />
      {/* сезонный адвент-календарь: показывается только в своём сезоне (см. lib/advent.ts) */}
      <Advent />
      {/* розовые секции брендбука чередуются с тёмными/кремовыми */}
      <DropSection />
      <Featured />
      <CharmCarousel />
      <Materials />
      <Scrapbook />
      <PackagingScroll />
      {/* разделитель — зайцы */}
      <BunnyDivider />
      <AboutTeaser />
    </>
  );
}
