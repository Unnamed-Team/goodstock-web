import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../../lib/seo_metadata";
import { ReposicionesPage } from "../../../views/reposiciones";
import { APP_ROUTES } from "../../../routes_config";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.reposiciones);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.reposiciones);

export default function PanelReposicionesRoute(): ReactElement {
  return <ReposicionesPage />;
}
