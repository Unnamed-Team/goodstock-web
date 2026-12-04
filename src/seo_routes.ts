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
  title: "GoodStock · Inteligencia de Inventario y Reposición en Tiempo Real",
  description:
    "Plataforma operativa de inventario en tiempo real: priorización de reposiciones, alertas en sala y mapa interactivo de tienda.",
  imagePath: "/og/og-goodstock.webp",
  themeColor: "#22C55E",
  robots: "index, follow",
  includeInSitemap: true,
  priority: 1.0,
  changefreq: "daily",
};

export const SEO_ROUTES: readonly SeoRouteEntry[] = [
  DEFAULT_SEO_ROUTE,
  {
    path: APP_ROUTES.reposiciones,
    title: "GoodStock · Reposiciones",
    description:
      "Cola priorizada de reposición en tienda, mapa interactivo y monitoreo de cámaras en tiempo real.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#22C55E",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.5,
    changefreq: "always",
  },
  {
    path: APP_ROUTES.alertas,
    title: "GoodStock · Alertas de Conciliación",
    description:
      "Revisión de diferencias de inventario, retiros pendientes de cierre en caja y alertas en góndola.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#22C55E",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.4,
    changefreq: "always",
  },
  {
    path: APP_ROUTES.inventario,
    title: "GoodStock · Inventario en Vivo",
    description:
      "Seguimiento detallado por producto entre góndola, bodega, carros de clientes y disponibilidad online.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#22C55E",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.4,
    changefreq: "always",
  },
  {
    path: APP_ROUTES.estadisticas,
    title: "GoodStock · Estadísticas",
    description:
      "Indicadores de ventas rescatadas, pérdidas evitadas, quiebres no detectados e historial de tienda.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#22C55E",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.4,
    changefreq: "hourly",
  },
  {
    path: APP_ROUTES.configuracion,
    title: "GoodStock · Configuración",
    description: "Parámetros operativos, apariencia y reglas de conciliación de GoodStock.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#22C55E",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.2,
    changefreq: "weekly",
  },
  {
    path: APP_ROUTES.sesion,
    title: "GoodStock · Sesión Operativa",
    description: "Perfil de operador y sucursal activa en GoodStock.",
    imagePath: "/og/og-goodstock.webp",
    themeColor: "#22C55E",
    robots: "noindex, nofollow",
    includeInSitemap: false,
    priority: 0.2,
    changefreq: "weekly",
  },
  {
    path: APP_ROUTES.tienda,
    title: "Cuadra · Supermercado Online con Stock en Tiempo Real",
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
    title: "Cuadra · Carrito de Compras",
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
