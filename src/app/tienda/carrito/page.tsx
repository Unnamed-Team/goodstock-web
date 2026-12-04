import type { Metadata, Viewport } from "next";
import type { ReactElement } from "react";
import { createRouteMetadata, createRouteViewport } from "../../../lib/seo_metadata";
import { TiendaCarritoPage } from "../../../views/tienda_carrito";
import { APP_ROUTES } from "../../../routes_config";

export const viewport: Viewport = createRouteViewport(APP_ROUTES.tiendaCarrito);
export const metadata: Metadata = createRouteMetadata(APP_ROUTES.tiendaCarrito);

export default function TiendaCarritoRoute(): ReactElement {
  return <TiendaCarritoPage />;
}
