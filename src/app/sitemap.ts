import type { MetadataRoute } from "next";
import { fetchCatalogServer, resolvePublicOrigin } from "../lib/server_api";
import { SEO_ROUTES } from "../seo_routes";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = resolvePublicOrigin();
  await fetchCatalogServer();
  const lastModified = new Date();

  return SEO_ROUTES.filter((entry) => entry.includeInSitemap).map((entry) => ({
    url: `${origin}${entry.path}`,
    lastModified,
    changeFrequency: entry.changefreq,
    priority: entry.priority,
  }));
}
