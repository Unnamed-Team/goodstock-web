import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../../lib/seo_metadata";
import { APP_ROUTES } from "../../../routes_config";
import { McpPage } from "../../../views/mcp";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.mcp);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.mcp);

export default function PanelMcpRoute(): ReactElement {
  return <McpPage />;
}
