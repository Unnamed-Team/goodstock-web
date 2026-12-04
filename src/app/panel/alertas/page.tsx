import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../../lib/seo_metadata";
import { AlertasPage } from "../../../views/alertas";
import { APP_ROUTES } from "../../../routes_config";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.alertas);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.alertas);

export default function PanelAlertasRoute(): ReactElement {
  return <AlertasPage />;
}
