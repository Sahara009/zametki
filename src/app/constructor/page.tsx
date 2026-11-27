import type { Metadata } from "next";
import ConstructorView from "@/components/constructor/ConstructorView";

export const metadata: Metadata = {
  title: "Конструктор",
  description: "Соберите свой кожаный блокнот: формат, кожа, цвет, бумага, застёжка, тиснение и шармы.",
};

export default function ConstructorPage() {
  return <ConstructorView />;
}
