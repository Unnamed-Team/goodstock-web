import type { ReactElement } from "react";
import { createBrowserRouter, Navigate, Outlet, type RouteObject } from "react-router";
import { PanelLayout } from "./components/layout/panel_layout";
import { useOperationsSession } from "./hooks/use_operations_session";
import { useRouteSeo } from "./hooks/use_route_seo";
import { AlertasPage } from "./pages/alertas";
import { ConfiguracionPage } from "./pages/configuracion";
import { EstadisticasPage } from "./pages/estadisticas";
import { InventarioPage } from "./pages/inventario";
import { ReposicionesPage } from "./pages/reposiciones";
import { SesionPage } from "./pages/sesion";
import { TiendaPage } from "./pages/tienda";
import { TiendaCarritoPage } from "./pages/tienda_carrito";
import { APP_ROUTES } from "./routes_config";

export { APP_ROUTES };

function RootLayout(): ReactElement {
  useOperationsSession();
  useRouteSeo();
  return <Outlet />;
}

function RedirectToReposiciones(): ReactElement {
  return <Navigate to={APP_ROUTES.reposiciones} replace />;
}

export const routeObjects: RouteObject[] = [
  {
    path: APP_ROUTES.root,
    Component: RootLayout,
    children: [
      {
        index: true,
        Component: RedirectToReposiciones,
      },
      {
        path: APP_ROUTES.operacionesLegacy.slice(1),
        Component: RedirectToReposiciones,
      },
      {
        path: APP_ROUTES.panel.slice(1),
        Component: PanelLayout,
        children: [
          {
            index: true,
            Component: RedirectToReposiciones,
          },
          {
            path: "reposiciones",
            Component: ReposicionesPage,
          },
          {
            path: "alertas",
            Component: AlertasPage,
          },
          {
            path: "inventario",
            Component: InventarioPage,
          },
          {
            path: "estadisticas",
            Component: EstadisticasPage,
          },
          {
            path: "configuracion",
            Component: ConfiguracionPage,
          },
          {
            path: "sesion",
            Component: SesionPage,
          },
        ],
      },
      {
        path: APP_ROUTES.tienda.slice(1),
        Component: TiendaPage,
      },
      {
        path: APP_ROUTES.tiendaCarrito.slice(1),
        Component: TiendaCarritoPage,
      },
      {
        path: "*",
        Component: RedirectToReposiciones,
      },
    ],
  },
];

export const appRouter = createBrowserRouter(routeObjects);
