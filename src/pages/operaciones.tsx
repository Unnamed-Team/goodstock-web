import type { ReactElement } from "react";
import { AlertTriangle, X } from "lucide-react";
import { AlertsReview } from "../components/ops_dashboard/alerts_review";
import { DevToolsFab } from "../components/ops_dashboard/dev_tools_fab";
import { PriorityQueue } from "../components/ops_dashboard/priority_queue";
import { SpatialTelemetryPanel } from "../components/ops_dashboard/spatial_telemetry_panel";
import { OpsHeader } from "../components/ui/ops_header";
import { useOperationsSession } from "../hooks/use_operations_session";
import { useGoodStockStore } from "../lib/ws_store";

export function OperacionesPage(): ReactElement {
  useOperationsSession();

  const errorBanner = useGoodStockStore((state) => state.errorBanner);
  const clearError = useGoodStockStore((state) => state.clearError);

  return (
    <div
      style={{ minBlockSize: "100dvh", inlineSize: "100%" }}
      className="grid grid-rows-[auto_1fr] bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
    >
      <header className="flex w-full flex-col gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-3">
        <OpsHeader />
        {errorBanner !== null ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--signal-critical)]/40 bg-[var(--signal-critical)]/10 px-3.5 py-2 text-xs text-[var(--signal-critical)]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="truncate font-medium">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              aria-label="Cerrar alerta de error"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-[var(--signal-critical)]/15"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </header>

      <main className="grid w-full grid-cols-1 items-start gap-4 p-4 pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <PriorityQueue />
          <AlertsReview />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
          <SpatialTelemetryPanel />
        </div>
      </main>

      <DevToolsFab />
    </div>
  );
}
