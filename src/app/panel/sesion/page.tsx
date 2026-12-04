import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../../lib/seo_metadata";
import { SesionPage } from "../../../views/sesion";
import { APP_ROUTES } from "../../../routes_config";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.sesion);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.sesion);

export default function PanelSesionRoute(): ReactElement {
  return <SesionPage />;
}
