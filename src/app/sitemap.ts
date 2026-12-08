import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/data";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: { path: string; priority: number; freq: "weekly" | "monthly" }[] = [
    { path: "", priority: 1, freq: "weekly" },
    { path: "/catalog", priority: 0.9, freq: "weekly" },
    { path: "/constructor", priority: 0.9, freq: "monthly" },
    { path: "/about", priority: 0.6, freq: "monthly" },
    { path: "/contacts", priority: 0.5, freq: "monthly" },
  ];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p.path}`, lastModified: now, changeFrequency: p.freq, priority: p.priority })),
    ...PRODUCTS.map((p) => ({
      url: `${SITE_URL}/catalog/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
