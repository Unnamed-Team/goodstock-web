import { fetchCatalogServer, resolvePublicOrigin } from "../../lib/server_api";
import { APP_ROUTES } from "../../routes_config";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const origin = resolvePublicOrigin();
  const catalog = await fetchCatalogServer();

  const productLines =
    catalog !== null && catalog.products.length > 0
      ? [
          "",
          `## Catálogo Vivo en ${catalog.store_name}`,
          ...catalog.products.map(
            (product) =>
              `- ${product.name} (${product.brand}, ${product.category}) · $${product.price_clp.toLocaleString("es-CL")} CLP [${product.sku_id}]`,
          ),
        ]
      : [];

  const lines: string[] = [
    "# GoodStock",
    "",
    "> Plataforma operativa de inventario en tiempo real para retail supermercadista, con conciliación visión-POS, estimación de stock cautivo en carros, priorización matemática de reposiciones y storefront omnicanal Cuadra.",
    "",
    "GoodStock mantiene el control vivo de la sala física y el e-commerce sobre SQLite WAL, FastAPI, WebSockets binarios (MessagePack), Next.js SSR y un contrato único OpenAPI.",
    "",
    "## Producto principal (GoodStock Panel)",
    `- [Panel de Reposiciones](${origin}${APP_ROUTES.reposiciones}): Vista operativa predeterminada con cola priorizada de reposición, mapa 3D isométrico, plano SVG y monitoreo de cámaras.`,
    `- [Alertas de Conciliación](${origin}${APP_ROUTES.alertas}): Resolución operativa de stock fantasma, retiros sin cierre POS y detecciones de baja confianza.`,
    `- [Inventario por SKU](${origin}${APP_ROUTES.inventario}): Tabla en vivo con stock en góndola, carros cautivos, unidades dispersas, trastienda, reservas y ATP online.`,
    `- [Estadísticas y Métricas](${origin}${APP_ROUTES.estadisticas}): Evolución histórica, quiebres ciegos evitados, sobreventas prevenidas y latencia del motor.`,
    "",
    "## Servidor MCP (Acceso directo para Agentes IA)",
    `- [Endpoint MCP (Streamable HTTP)](${origin}/mcp): Servidor MCP oficial (SDK Python) compatible con Claude, Cursor, Antigravity y VS Code.`,
    `- [Credenciales y Permisos MCP](${origin}${APP_ROUTES.mcp}): Exclusivo de Supervisor activo; permite generar o rotar 1 token por tienda y ajustar permisos de 3 estados (Desactivado, Solo lectura, Lectura y escritura) por módulo.`,
    "- Autenticación soportada: header `Authorization: Bearer <token>` (recomendado) o enlace directo `?token=<token>`.",
    "- Administración MCP vía API: `GET/PUT /api/mcp/config` y `POST/DELETE /api/mcp/token`.",
    "",
    "## Tienda Virtual (Cuadra)",
    `- [Tienda Virtual Cuadra](${origin}${APP_ROUTES.tienda}): Supermercado online conectado en tiempo real al ATP omnicanal de la sucursal.`,
    `- [Carrito Cuadra](${origin}${APP_ROUTES.tiendaCarrito}): Resumen y confirmación idempotente de despacho a domicilio.`,
    "",
    "## API y Contratos OpenAPI",
    `- [OpenAPI Schema](${origin}/openapi.json): Especificación OpenAPI completa del backend REST, contratos de catálogo y eventos WebSocket.`,
    `- [Documentación Interactiva API](${origin}/docs): Interfaz Swagger UI generada desde OpenAPI.`,
    `- [Health Check](${origin}/api/health): Estado del servicio, escenarios activos y uptime en milisegundos.`,
    `- [Catálogo de Productos](${origin}/api/catalog): Catálogo completo de SKUs, URLs de imagen, precios CLP y enlaces causales.`,
    ...productLines,
    "",
    "## Optional",
    `- [Configuración](${origin}${APP_ROUTES.configuracion}): Apariencia, parámetros de conciliación y utilidades de simulación.`,
    `- [Sesión de Operador](${origin}${APP_ROUTES.sesion}): Datos de turno y perfil operativo activo.`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
