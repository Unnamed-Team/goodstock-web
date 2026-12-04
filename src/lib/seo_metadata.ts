import type { Metadata, Viewport } from "next";
import { resolvePublicOrigin } from "./server_api";
import { DEFAULT_SEO_ROUTE, SEO_ROUTES, type SeoRouteEntry } from "../seo_routes";

export function findSeoEntry(path: string): SeoRouteEntry {
  return (
    SEO_ROUTES.find((entry) => entry.path === path) ?? DEFAULT_SEO_ROUTE
  );
}

export function createRouteViewport(path: string): Viewport {
  const entry = findSeoEntry(path);
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: entry.themeColor,
    colorScheme: "light dark",
  };
}

export function createRouteMetadata(path: string): Metadata {
  const entry = findSeoEntry(path);
  const origin = resolvePublicOrigin();
  const canonicalUrl = `${origin}${entry.path}`;
  const isIndexable = entry.robots === "index, follow";
  const siteName = entry.path.startsWith("/tienda") ? "Cuadra" : "GoodStock";

  return {
    title: entry.title,
    description: entry.description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: isIndexable,
      follow: isIndexable,
    },
    openGraph: {
      type: "website",
      siteName,
      locale: "es_CL",
      title: entry.title,
      description: entry.description,
      url: canonicalUrl,
      images: [
        {
          url: `${origin}${entry.imagePath}`,
          width: 1200,
          height: 630,
          alt: entry.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: entry.title,
      description: entry.description,
      images: [`${origin}${entry.imagePath}`],
    },
  };
}
