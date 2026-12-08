import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import ConstructorView from "@/components/constructor/ConstructorView";

export const metadata: Metadata = pageMeta({
  title: "Конструктор блокнота",
  description: "Соберите свой кожаный блокнот онлайн: формат, кожа и цвет, бумага, кармашки, цвет шнура, тиснение инициалов и шармы — цена считается сразу.",
  path: "/constructor",
});

export default function ConstructorPage() {
  return <ConstructorView />;
}
