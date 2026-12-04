import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../../lib/seo_metadata";
import { EstadisticasPage } from "../../../views/estadisticas";
import { APP_ROUTES } from "../../../routes_config";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.estadisticas);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.estadisticas);

export default function PanelEstadisticasRoute(): ReactElement {
  return <EstadisticasPage />;
}
