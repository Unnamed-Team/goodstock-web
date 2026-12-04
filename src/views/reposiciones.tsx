"use client";

import { useMemo, type ReactElement } from "react";
import { ArrowRight, ShieldAlert } from "lucide-react";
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--signal-amber)]/40 bg-[var(--signal-amber)]/10 px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-[var(--signal-amber)]">
            <ShieldAlert className="size-4 shrink-0" />
            <span className="font-medium">
              {pendingAlerts}{" "}
              {pendingAlerts === 1
                ? "diferencia de stock por verificar"
                : "diferencias de stock por verificar"}
            </span>
          </div>
          <Link
            href={APP_ROUTES.alertas}
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)] hover:underline"
          >
            <span>Ir a Alertas</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      ) : null}

      <div className="grid w-full grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <PriorityQueue />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
          <SpatialTelemetryPanel />
        </div>
      </div>
    </div>
  );
}
