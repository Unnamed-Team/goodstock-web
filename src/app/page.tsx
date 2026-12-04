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
      "Plataforma operativa de inventario en tiempo real: priorización de reposiciones, conciliación visión-POS, detección de stock cautivo y gemelo digital 3D.",
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schemaLd).replace(/</g, "\\u003c"),
        }}
      />
      <RedirectToPanel />
      <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
        GoodStock · Inteligencia de Inventario en Tiempo Real
      </h1>
      <p className="text-sm text-[var(--ink-secondary)]">
        Priorización causal de reposiciones, conciliación visión-POS, detección de stock cautivo en carros y gemelo digital 3D conectado al storefront Cuadra.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href={APP_ROUTES.reposiciones}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--brand-green)] px-6 text-sm font-semibold text-[var(--brand-green-ink)]"
        >
          Abrir Panel de Reposiciones
        </Link>
        <Link
          href={APP_ROUTES.tienda}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--border-strong)] px-6 text-sm font-semibold text-[var(--ink-primary)]"
        >
          Ir a Tienda Virtual Cuadra
        </Link>
      </div>
    </main>
  );
}
