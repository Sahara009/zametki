import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import CatalogView from "@/components/catalog/CatalogView";

export const metadata: Metadata = pageMeta({
  title: "Каталог кожаных блокнотов",
  description: "Модели кожаных блокнотов ручной работы: гладкая кожа, замша, крокодиловое тиснение, Crazy Horse. Сошьём такой же под заказ за 2–3 недели.",
  path: "/catalog",
});

export default function CatalogPage() {
  return <CatalogView />;
}
