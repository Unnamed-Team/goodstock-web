import Link from "next/link";
import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { RedirectToPanel } from "../components/navigation/redirect_to_panel";
import { createRouteMetadata, createRouteViewport } from "../lib/seo_metadata";
import { resolvePublicOrigin } from "../lib/server_api";
import { APP_ROUTES } from "../routes_config";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.root);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.root);

export default function HomePage(): ReactElement {
  const origin = resolvePublicOrigin();
  const schemaLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "GoodStock",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: `${origin}/`,
    image: `${origin}/og/og-goodstock.webp`,
    description:
      "Plataforma operativa de inventario en tiempo real: priorización de reposiciones, control en sala, disponibilidad online y mapa interactivo de tienda.",
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-start justify-center gap-6 px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schemaLd).replace(/</g, "\\u003c"),
        }}
      />
      <RedirectToPanel />
      <p className="flex items-center gap-3">
        <img src="/favicon.svg" alt="" className="size-11" />
        <span className="font-display text-xl font-extrabold">GoodStock</span>
      </p>
      <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
        Qué reponer primero y dónde está
      </h1>
      <p className="text-lg text-[var(--ink-secondary)]">
        El panel de sala ordena las reposiciones, avisa las diferencias de stock, muestra cada producto en el mapa y expone un servidor MCP para agentes IA.
      </p>
      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <Link href={APP_ROUTES.reposiciones} className="btn btn-primary min-h-13">
          Abrir el panel
        </Link>
        <Link href={APP_ROUTES.tienda} className="btn btn-secondary min-h-13">
          Ver la tienda de ejemplo, Cuadra
        </Link>
      </div>
    </main>
  );
}
