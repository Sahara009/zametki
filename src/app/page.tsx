import Hero from "@/components/home/Hero";
import Leaves from "@/components/home/Leaves";
import Scrapbook from "@/components/home/Scrapbook";
import { AboutTeaser, Featured, Materials, Packaging } from "@/components/home/Sections";
import CharmCarousel from "@/components/charms/CharmCarousel";
import DropSection from "@/components/home/DropSection";

// дата дропа сравнивается на сервере — обновляем страницу раз в 10 минут
export const revalidate = 600;

export default function Home() {
  return (
    <>
      <Hero />
      <Leaves />
      {/* розовые секции брендбука чередуются с тёмными/кремовыми */}
      <DropSection />
      <Featured />
      <CharmCarousel />
      <Materials />
      <Scrapbook />
      <Packaging />
      <AboutTeaser />
    </>
  );
}
