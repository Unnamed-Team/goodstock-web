"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import "../../styles/panel_tour.css";
import { APP_ROUTES as routes } from "../../routes_config";
import { useOpsUiStore, type SpatialTabId } from "../../stores/ops_ui_store";

type Stop = {
  path: string;
  target: string;
  title: string;
  description: string;
  tab?: SpatialTabId;
};

const stops: Stop[] = [
  {
    path: routes.reposiciones,
    target: "#priority-queue-heading",
    title: "Qué reponer",
    description:
      "Las reposiciones se agrupan por prioridad automática. Cada tarjeta muestra el stock actual sobre la capacidad (x/n), la grilla de unidades y el acceso directo para verificar diferencias.",
  },
  {
    path: routes.reposiciones,
    target: "#spatial-tab-3d",
    tab: "3d",
    title: "Mapa de sala",
    description:
      "La vista 3D ubica las góndolas y el pasillo seleccionado dentro de la tienda en tiempo real.",
  },
  {
    path: routes.reposiciones,
    target: 'nav[aria-label="Pasillos"]',
    tab: "3d",
    title: "Selector de pasillos",
    description:
      "Elige cualquier pasillo por número para enfocarlo directamente en el mapa y revisar el stock de todas sus secciones.",
  },
  {
    path: routes.reposiciones,
    target: "#spatial-tab-cameras",
    tab: "cameras",
    title: "Cámaras",
    description:
      "La galería permite consultar las vistas disponibles para revisar la zona de una diferencia de stock.",
  },
  {
    path: routes.reposiciones,
    target: "#spatial-tab-plan",
    tab: "plan",
    title: "Plano",
    description:
      "Usa la vista superior para ubicar pasillos y consultar rápidamente el estado de cada góndola.",
  },
  {
    path: routes.alertas,
    target: '[aria-label="Filtrar alertas"]',
    title: "Bandeja de alertas",
    description:
      "Además del acceso rápido en cada tarjeta de reposición, aquí ves todas las diferencias pendientes en un solo lugar.",
  },
  {
    path: routes.inventario,
    target: "main input",
    title: "Buscar en inventario",
    description: "Encuentra cualquier producto por nombre o pasillo.",
  },
  {
    path: routes.inventario,
    target: '[aria-label="Filtrar por stock"]',
    title: "Existencias por ubicación",
    description:
      "Compara lo que queda en góndola, bodega y carros con el stock del sistema y la disponibilidad online.",
  },
  {
    path: routes.estadisticas,
    target: "#impacto-historico",
    title: "Evolución de las ventas",
    description:
      "Consulta cómo cambian las ventas rescatadas, las pérdidas sin registro y las ventas en riesgo en sala.",
  },
  {
    path: routes.estadisticas,
    target: "#riesgo-por-producto",
    title: "Riesgo por producto",
    description:
      "Compara la probabilidad de quiebre y su impacto en los productos que suelen comprarse juntos.",
  },
  {
    path: routes.configuracion,
    target: '[aria-label="Selector de tema"]',
    title: "Configuración",
    description:
      "Ajusta la apariencia del panel y los parámetros de verificación según las condiciones de la tienda.",
  },
  {
    path: routes.mcp,
    target: "#mcp-server-section",
    title: "Conecta tu IA (Servidor MCP)",
    description:
      "Como Supervisor puedes copiar tu token MCP, elegir qué puede ver o modificar tu asistente IA y conectarlo en vivo a la tienda.",
  },
  {
    path: routes.sesion,
    target: "main section",
    title: "Sesión y turno",
    description:
      "Revisa el operador, su rol y la sucursal asignada antes de iniciar el turno.",
  },
  {
    path: routes.tienda,
    target: "#catalog-heading",
    title: "Tienda demostrativa Cuadra",
    description:
      "Cuadra es una tienda virtual de demostración conectada al mismo inventario en vivo para mostrar cómo un cliente aprovecha GoodStock.",
  },
  {
    path: routes.tiendaCarrito,
    target: "main h1",
    title: "Carrito de demostración",
    description:
      "Aquí se refleja la disponibilidad real y el rescate automático ante quiebres. Puedes finalizar el recorrido o volver a cualquier paso.",
  },
];

const seenKey = "goodstock:recorrido-panel:v3";

export function PanelTour(): null {
  const router = useRouter();
  const path = usePathname();
  const parameter = useSearchParams().get("paso");

  useEffect(() => {
    function visit(index: number): void {
      const destination = stops[index];
      if (destination !== undefined) {
        router.replace(`${destination.path}?paso=${index + 1}`, { scroll: false });
      }
    }

    if (parameter === null) {
      if (path !== routes.reposiciones) {
        return;
      }
      try {
        if (!localStorage.getItem(seenKey)) {
          visit(0);
        }
      } catch {
        return;
      }
      return;
    }

    const index = Number(parameter) - 1;
    const stop = stops[index];
    if (stop === undefined || stop.path !== path) {
      return;
    }
    try {
      localStorage.setItem(seenKey, "1");
    } catch {
      void 0;
    }
    if (stop.tab !== undefined) {
      useOpsUiStore.getState().setSpatialTab(stop.tab);
    }

    let mounted = true;
    let skipButtonEl: HTMLButtonElement | null = null;
    let highlightTimer: number | null = null;

    const highlightSkip = (): void => {
      if (skipButtonEl === null) {
        return;
      }
      if (highlightTimer !== null) {
        window.clearTimeout(highlightTimer);
      }
      skipButtonEl.classList.remove("gs-tour-skip-highlight");
      void skipButtonEl.offsetWidth;
      skipButtonEl.classList.add("gs-tour-skip-highlight");
      skipButtonEl.focus({ preventScroll: true });
      highlightTimer = window.setTimeout(() => {
        skipButtonEl?.classList.remove("gs-tour-skip-highlight");
        highlightTimer = null;
      }, 950);
    };

    const guide = driver({
      popoverClass:
        path === routes.tienda || path === routes.tiendaCarrito
          ? "gs-tour gs-tour-store cuadra"
          : "gs-tour",
      stageRadius: 10,
      overlayOpacity: 0.55,
      animate: false,
      allowClose: false,
      overlayClickBehavior: () => {
        highlightSkip();
      },
      showButtons: ["previous", "next"],
      disableActiveInteraction: true,
      showProgress: true,
      progressText: "{{current}} de {{total}}",
      nextBtnText: "Siguiente",
      prevBtnText: "Atrás",
      doneBtnText: "Finalizar",
      onPopoverRender: (popover) => {
        const existingSkip = popover.footerButtons.querySelector(".gs-tour-skip-btn");
        if (existingSkip !== null) {
          existingSkip.remove();
        }
        const skipButton = document.createElement("button");
        skipButton.type = "button";
        skipButton.textContent = "Skip";
        skipButton.setAttribute("aria-label", "Saltar recorrido");
        skipButton.className = "driver-popover-footer-btn gs-tour-skip-btn";
        skipButton.addEventListener("click", () => {
          guide.destroy();
        });
        popover.footerButtons.prepend(skipButton);
        skipButtonEl = skipButton;
      },
      steps: stops.map(({ target, title, description }) => ({
        element: document.querySelector(target) ?? undefined,
        popover: { title, description },
      })),
      onNextClick: () => {
        if (index + 1 < stops.length) {
          visit(index + 1);
        } else {
          guide.destroy();
        }
      },
      onPrevClick: () => {
        if (index > 0) {
          visit(index - 1);
        }
      },
      onDestroyed: () => {
        if (highlightTimer !== null) {
          window.clearTimeout(highlightTimer);
          highlightTimer = null;
        }
        skipButtonEl = null;
        if (mounted) {
          router.replace(path, { scroll: false });
        }
      },
    });
    guide.drive(index);
    return () => {
      mounted = false;
      if (highlightTimer !== null) {
        window.clearTimeout(highlightTimer);
      }
      if (guide.isActive()) {
        guide.destroy();
      }
    };
  }, [path, parameter, router]);

  return null;
}
