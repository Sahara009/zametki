import type { Metadata } from "next";
import CatalogView from "@/components/catalog/CatalogView";

export const metadata: Metadata = {
  title: "Каталог",
  description: "Модели кожаных блокнотов ручной работы — сошьём такой же под заказ.",
};

export default function CatalogPage() {
  return <CatalogView />;
}
