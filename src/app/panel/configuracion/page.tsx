import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../../lib/seo_metadata";
import { ConfiguracionPage } from "../../../views/configuracion";
import { APP_ROUTES } from "../../../routes_config";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.configuracion);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.configuracion);

export default function PanelConfiguracionRoute(): ReactElement {
  return <ConfiguracionPage />;
}
