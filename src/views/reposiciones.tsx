"use client";

import { useMemo, type ReactElement } from "react";
import { Map as MapIcon, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { PriorityQueue } from "../components/ops_dashboard/priority_queue";
import { SpatialTelemetryPanel } from "../components/ops_dashboard/spatial_telemetry_panel";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";

export function ReposicionesPage(): ReactElement {
  const alerts = useGoodStockStore((state) => state.alerts);

  const pendingAlerts = useMemo(
    () => alerts.filter((alert) => alert.status === "PENDING_REVIEW").length,
    [alerts],
  );

  return (
    <div className="flex flex-col gap-4">
      {pendingAlerts > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-md bg-[var(--attention)] py-1 pr-1 pl-3 text-[var(--attention-ink)]">
          <p className="flex items-center gap-2 py-2 font-bold">
            <ShieldAlert aria-hidden="true" className="size-5 shrink-0" />
            {pendingAlerts}{" "}
            {pendingAlerts === 1
              ? "diferencia de stock por verificar"
              : "diferencias de stock por verificar"}
          </p>
          <Link
            href={APP_ROUTES.alertas}
            className="inline-flex min-h-11 items-center gap-1.5 rounded px-3 font-bold underline underline-offset-4"
          >
            Revisar alertas
          </Link>
        </div>
      ) : null}

      <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <a
            href="#mapa-de-sala"
            className="inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-[var(--action-text)] underline underline-offset-4 lg:hidden"
          >
            <MapIcon aria-hidden="true" className="size-4" />
            Ir al mapa de sala
          </a>
          <PriorityQueue />
        </div>
        <div id="mapa-de-sala" className="flex min-w-0 scroll-mt-4 flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
          <SpatialTelemetryPanel />
        </div>
      </div>
    </div>
  );
}
