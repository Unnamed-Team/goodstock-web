import { APP_ROUTES } from "./routes_config";

export type SeoRouteEntry = {
  path: string;
  title: string;
  description: string;
  imagePath: string;
  themeColor: string;
  robots: "index, follow" | "noindex, nofollow";
  includeInSitemap: boolean;
  priority: number;
  changefreq: "always" | "hourly" | "daily" | "weekly";
};

export const SITE_HOSTNAME = "https://goodstock.up.railway.app";

export const DEFAULT_SEO_ROUTE: SeoRouteEntry = {
  path: APP_ROUTES.root,
  title: "GoodStock: qué reponer primero y dónde está",
  description:
    "Plataforma operativa de inventario en tiempo real: priorización de reposiciones, alertas en sala y mapa interactivo de tienda.",
  imagePath: "/og/og-goodstock.webp",
  themeColor: "#1F4FD1",
  robots: "index, follow",
  includeInSitemap: true,
  priority: 1.0,
  changefreq: "daily",
};

export const SEO_ROUTES: readonly SeoRouteEntry[] = [
  DEFAULT_SEO_ROUTE,
  {
    path: APP_ROUTES.reposiciones,
    title: "Reposiciones | GoodStock",
    description:
      "Cola priorizada de reposición en tienda, mapa interactivo y monitoreo de cámaras en tiempo real.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#1F4FD1",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.5,
    changefreq: "always",
  },
  {
    path: APP_ROUTES.alertas,
    title: "Alertas de conciliación | GoodStock",
    description:
      "Revisión de diferencias de inventario, retiros pendientes de cierre en caja y alertas en góndola.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#1F4FD1",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.4,
    changefreq: "always",
  },
  {
    path: APP_ROUTES.inventario,
    title: "Inventario en vivo | GoodStock",
    description:
      "Seguimiento detallado por producto entre góndola, bodega, carros de clientes y disponibilidad online.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#1F4FD1",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.4,
    changefreq: "always",
  },
  {
    path: APP_ROUTES.estadisticas,
    title: "Estadísticas | GoodStock",
    description:
      "Indicadores de ventas rescatadas, pérdidas evitadas, quiebres no detectados e historial de tienda.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#1F4FD1",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.4,
    changefreq: "hourly",
  },
  {
    path: APP_ROUTES.configuracion,
    title: "Configuración | GoodStock",
    description: "Parámetros operativos, apariencia y reglas de conciliación de GoodStock.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#1F4FD1",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.2,
    changefreq: "weekly",
  },
  {
    path: APP_ROUTES.mcp,
    title: "Servidor MCP | GoodStock",
    description:
      "Credenciales de acceso y permisos por módulo del servidor MCP para conectar agentes IA.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#1F4FD1",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.2,
    changefreq: "weekly",
  },
  {
    path: APP_ROUTES.sesion,
    title: "Sesión operativa | GoodStock",
    description: "Perfil de operador y sucursal activa en GoodStock.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#1F4FD1",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.2,
    changefreq: "weekly",
  },
  {
    path: APP_ROUTES.tienda,
    title: "Cuadra, supermercado en línea",
    description:
      "Comestibles frescos con disponibilidad omnicanal verificada al instante y despacho hoy en Cuadra.",
    imagePath: "/og/og-cuadra.webp",
    themeColor: "#FF4D00",
    robots: "index, follow",
    includeInSitemap: true,
    priority: 0.9,
    changefreq: "hourly",
  },
  {
    path: APP_ROUTES.tiendaCarrito,
    title: "Carrito | Cuadra",
    description: "Resumen y pago seguro de tu pedido de comestibles en Cuadra.",
    imagePath: "/og/og-cuadra.webp",
    themeColor: "#FF4D00",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.2,
    changefreq: "daily",
  },
];

export const SITEMAP_DYNAMIC_ROUTES: readonly string[] = SEO_ROUTES.filter(
  (entry) => entry.includeInSitemap,
).map((entry) => entry.path);
