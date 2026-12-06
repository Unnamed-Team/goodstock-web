import type { MetadataRoute } from "next";
import { APP_ROUTES } from "../routes_config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GoodStock",
    short_name: "GoodStock",
    description:
      "Plataforma operativa de inventario y reposición en tiempo real para retail.",
    start_url: APP_ROUTES.reposiciones,
    display: "standalone",
    background_color: "#EEF1F4",
    theme_color: "#1F4FD1",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
