import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../lib/seo_metadata";
import {
  fetchCatalogServer,
  fetchInventoryServer,
  resolvePublicOrigin,
} from "../../lib/server_api";
import { WORKSPACE_COOKIE_NAME } from "../../lib/workspace_session";
import { TiendaPage } from "../../views/tienda";
import { APP_ROUTES } from "../../routes_config";
import type { SkuInventoryState } from "../../services/api_client";

export const dynamic = "force-dynamic";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.tienda);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.tienda);

export default async function TiendaRoute(): Promise<ReactElement> {
  const origin = resolvePublicOrigin();
  const cookieStore = await cookies();
  const workspaceId = cookieStore.get(WORKSPACE_COOKIE_NAME)?.value;
  const [catalog, inventoryList] = await Promise.all([
    fetchCatalogServer(workspaceId),
    fetchInventoryServer("sim_lider", workspaceId),
  ]);

  const initialInventoryBySku: Record<string, SkuInventoryState> = {};
  for (const row of inventoryList) {
    initialInventoryBySku[row.sku_id] = row;
  }

  const initialProducts = catalog?.products ?? [];
  const storeName = catalog?.store_name ?? "Cuadra";

  const schemaLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "GroceryStore",
        name: "Cuadra",
        url: `${origin}${APP_ROUTES.tienda}`,
        image: `${origin}/og/og-cuadra.webp`,
        priceRange: "CLP",
        description:
          "Comestibles frescos con disponibilidad omnicanal verificada al instante y despacho hoy en Cuadra.",
      },
      ...(initialProducts.length > 0
        ? [
            {
              "@type": "ItemList",
              itemListElement: initialProducts.map((product, index) => {
                const available =
                  initialInventoryBySku[product.sku_id]?.available_online ??
                  product.initial_stock;
                return {
                  "@type": "ListItem",
                  position: index + 1,
                  item: {
                    "@type": "Product",
                    sku: product.sku_id,
                    name: product.name,
                    brand: {
                      "@type": "Brand",
                      name: product.brand,
                    },
                    category: product.category,
                    image: product.image_url.startsWith("http")
                      ? product.image_url
                      : `${origin}${product.image_url}`,
                    offers: {
                      "@type": "Offer",
                      priceCurrency: "CLP",
                      price: product.price_clp,
                      availability:
                        available > 0
                          ? "https://schema.org/InStock"
                          : "https://schema.org/OutOfStock",
                    },
                  },
                };
              }),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schemaLd).replace(/</g, "\\u003c"),
        }}
      />
      <TiendaPage
        initialStoreName={storeName}
        initialProducts={initialProducts}
        initialCausalLinks={catalog?.causal_links ?? []}
        initialInventoryBySku={initialInventoryBySku}
      />
    </>
  );
}
