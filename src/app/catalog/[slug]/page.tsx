import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PRODUCTS } from "@/lib/data";
import ProductView from "@/components/catalog/ProductView";
import { OG_IMAGE, SITE_NAME, SITE_URL, ldJson, pageMeta } from "@/lib/seo";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = PRODUCTS.find((x) => x.slug === slug);
  return p ? pageMeta({ title: `${p.name} — кожаный блокнот ручной работы`, description: p.story, path: `/catalog/${p.slug}` }) : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PRODUCTS.find((x) => x.slug === slug);
  if (!p) notFound();
  // разметка товара для поисковиков: цена, наличие (дроп — в наличии/распродан, остальное — под заказ)
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.story,
    image: `${SITE_URL}${OG_IMAGE.url}`,
    brand: { "@type": "Brand", name: SITE_NAME },
    url: `${SITE_URL}/catalog/${p.slug}`,
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: "RUB",
      url: `${SITE_URL}/catalog/${p.slug}`,
      availability: p.drop ? ((p.stock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut") : "https://schema.org/MadeToOrder",
    },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(ld)} />
      <ProductView p={p} />
    </>
  );
}
