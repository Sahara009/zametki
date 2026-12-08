import type { NextConfig } from "next";

// Сборка для GitHub Pages (статичный сайт в подпапке /<имя репозитория>).
// Включается переменной PAGES_BASE в .github/workflows/pages.yml; обычная сборка не меняется.
const pagesBase = process.env.PAGES_BASE;

const nextConfig: NextConfig = pagesBase
  ? {
      reactStrictMode: true,
      output: "export",
      basePath: pagesBase,
      trailingSlash: true,
      images: { unoptimized: true },
      // демо-сборка не должна падать из-за строгости типов; типы проверяем отдельно: npm run typecheck
      typescript: { ignoreBuildErrors: true },
    }
  : {
      reactStrictMode: true,
      // на Vercel демо-сборка не падает из-за строгости типов (типы проверяем отдельно: npm run typecheck)
      typescript: { ignoreBuildErrors: Boolean(process.env.VERCEL) },
      images: {
        formats: ["image/avif", "image/webp"],
      },
      async headers() {
        return [
          {
            source: "/(brand|images|textures|fonts)/:path*",
            headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
          },
        ];
      },
    };

export default nextConfig;
