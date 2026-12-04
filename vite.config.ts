import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import Sitemap from "vite-plugin-sitemap";
import { SEO_ROUTES, SITE_HOSTNAME, SITEMAP_DYNAMIC_ROUTES } from "./src/seo_routes";

const sitemapRoutes = SEO_ROUTES.filter((entry) => entry.includeInSitemap);
const changefreqByRoute: Record<string, string> = Object.fromEntries(
  sitemapRoutes.map((entry) => [entry.path, entry.changefreq]),
);
const priorityByRoute: Record<string, number> = Object.fromEntries(
  sitemapRoutes.map((entry) => [entry.path, entry.priority]),
);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    Sitemap({
      hostname: SITE_HOSTNAME,
      dynamicRoutes: [...SITEMAP_DYNAMIC_ROUTES],
      changefreq: changefreqByRoute,
      priority: priorityByRoute,
      readable: true,
      generateRobotsTxt: true,
      robots: [
        {
          userAgent: "*",
          allow: ["/", "/tienda"],
          disallow: ["/panel/", "/tienda/carrito", "/api/", "/ws/"],
        },
      ],
    }),
  ],
  build: {
    target: "esnext",
    outDir: "dist",
  },
  server: {
    proxy: {
      "/api": "http://127.0.0.1:7860",
      "/ws": {
        target: "ws://127.0.0.1:7860",
        ws: true,
      },
    },
  },
});
