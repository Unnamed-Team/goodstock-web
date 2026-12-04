import type { MetadataRoute } from "next";
import { resolvePublicOrigin } from "../lib/server_api";
import { APP_ROUTES } from "../routes_config";

export default function robots(): MetadataRoute.Robots {
  const origin = resolvePublicOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: [APP_ROUTES.root, APP_ROUTES.tienda],
        disallow: [
          `${APP_ROUTES.panel}/`,
          APP_ROUTES.tiendaCarrito,
          "/api/",
          "/ws/",
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
