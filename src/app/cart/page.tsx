import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import CartView from "@/components/cart/CartView";

export const metadata: Metadata = pageMeta({ title: "Корзина", path: "/cart", noindex: true });

export default function CartPage() {
  return <CartView />;
}
