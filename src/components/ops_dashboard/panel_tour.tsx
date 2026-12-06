"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import "../../styles/panel_tour.css";
import { APP_ROUTES as routes } from "../../routes_config";
import { useOpsUiStore, type SpatialTabId } from "../../stores/ops_ui_store";

type Stop = { path: string; target: string; title: string; description: string; tab?: SpatialTabId };

const stops: Stop[] = [
  { path: routes.reposiciones, target: "#priority-queue-heading", title: "Qué reponer", description: "La cola reúne los productos que necesitan reposición. Selecciona una tarea para localizar su góndola." },
  { path: routes.reposiciones, target: "#spatial-tab-3d", tab: "3d", title: "Mapa de sala", description: "La vista 3D sitúa las góndolas y el pasillo seleccionado dentro de la tienda." },
  { path: routes.reposiciones, target: "#spatial-tab-cameras", tab: "cameras", title: "Cámaras", description: "La galería permite consultar las vistas disponibles para revisar la zona de una alerta." },
  { path: routes.reposiciones, target: "#spatial-tab-plan", tab: "plan", title: "Plano", description: "Usa la vista superior para ubicar los pasillos y consultar los productos de una góndola." },
  { path: routes.alertas, target: '[aria-label="Filtrar alertas"]', title: "Revisión de alertas", description: "Usa los filtros para encontrar las diferencias pendientes de revisión." },
  { path: routes.inventario, target: "main input", title: "Buscar en inventario", description: "Encuentra un producto por producto o pasillo." },
  { path: routes.inventario, target: '[aria-label="Filtrar por stock"]', title: "Existencias por ubicación", description: "Compara lo que queda en góndola, trastienda y carros con el stock contable y la disponibilidad online." },
  { path: routes.estadisticas, target: "#impacto-historico", title: "Evolución de las ventas", description: "Consulta cómo cambian los ingresos rescatados, las pérdidas y las ventas en riesgo." },
  { path: routes.estadisticas, target: "#riesgo-por-producto", title: "Riesgo por producto", description: "Compara la probabilidad de quiebre y su impacto en los productos que suelen comprarse juntos." },
  { path: routes.configuracion, target: '[aria-label="Selector de tema"]', title: "Configuración", description: "Desde aquí puedes ajustar la apariencia del panel a las condiciones de trabajo de la sala." },
  { path: routes.sesion, target: "main section", title: "Sesión y turno", description: "Revisa el operador, su rol y la sucursal asignada antes de iniciar el turno." },
  { path: routes.tienda, target: "#catalog-heading", title: "Tienda virtual", description: "Así ven los clientes el catálogo. Desde una ficha pueden consultar un producto y agregarlo al carrito." },
  { path: routes.tiendaCarrito, target: "main h1", title: "Carrito", description: "Aquí el cliente revisa su selección antes de confirmar el pedido. Puedes finalizar la guía o volver a cualquiera de sus pasos." },
];

const seenKey = "goodstock:recorrido-panel:v2";

export function PanelTour(): null {
  const router = useRouter();
  const path = usePathname();
  const parameter = useSearchParams().get("paso");
  useEffect(() => {
    function visit(index: number): void {
      const destination = stops[index];
      if (destination) router.replace(destination.path + "?paso=" + (index + 1), { scroll: false });
    }
    if (parameter === null) {
      if (path !== routes.reposiciones) return;
      try {
        if (!localStorage.getItem(seenKey)) visit(0);
      } catch {}
      return;
    }
    const index = Number(parameter) - 1;
    const stop = stops[index];
    if (!stop || stop.path !== path) return;
    try { localStorage.setItem(seenKey, "1"); } catch {}
    if (stop.tab) useOpsUiStore.getState().setSpatialTab(stop.tab);
    let mounted = true;
    const guide = driver({
      popoverClass: path === routes.tienda || path === routes.tiendaCarrito ? "gs-tour gs-tour-store cuadra" : "gs-tour",
      stageRadius: 10,
      overlayOpacity: 0.55,
      animate: false,
      disableActiveInteraction: true,
      showProgress: true,
      progressText: "{{current}} de {{total}}",
      nextBtnText: "Siguiente",
      prevBtnText: "Atrás",
      doneBtnText: "Finalizar",
      closeBtnLabel: "Cerrar recorrido",
      steps: stops.map(({ target, title, description }) => ({
        element: document.querySelector(target) ?? undefined,
        popover: { title, description },
      })),
      onNextClick: () => { if (index + 1 < stops.length) visit(index + 1); else guide.destroy(); },
      onPrevClick: () => { if (index > 0) visit(index - 1); },
      onDestroyed: () => { if (mounted) router.replace(path, { scroll: false }); },
    });
    guide.drive(index);
    return () => {
      mounted = false;
      if (guide.isActive()) guide.destroy();
    };
  }, [path, parameter, router]);
  return null;
}
