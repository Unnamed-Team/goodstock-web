import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../../lib/seo_metadata";
import { InventarioPage } from "../../../views/inventario";
import { APP_ROUTES } from "../../../routes_config";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.inventario);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.inventario);

export default function PanelInventarioRoute(): ReactElement {
  return <InventarioPage />;
}
