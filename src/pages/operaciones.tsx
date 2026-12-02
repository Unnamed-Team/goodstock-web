import { useEffect } from "react";
import type { ReactElement } from "react";
import { AlertTriangle, X } from "lucide-react";
import { AbMetricsBar } from "../components/ops_dashboard/ab_metrics_bar";
import { AlertsReview } from "../components/ops_dashboard/alerts_review";
import { PriorityQueue } from "../components/ops_dashboard/priority_queue";
import { ScenarioControls } from "../components/ops_dashboard/scenario_controls";
import { SpatialTelemetryPanel } from "../components/ops_dashboard/spatial_telemetry_panel";
import { useGoodStockStore } from "../lib/ws_store";

export function OperacionesPage(): ReactElement {
  const initialize = useGoodStockStore((state) => state.initialize);
  const disconnect = useGoodStockStore((state) => state.disconnect);
  const errorBanner = useGoodStockStore((state) => state.errorBanner);
  const clearError = useGoodStockStore((state) => state.clearError);

  useEffect(() => {
    void initialize();
    return (): void => {
      disconnect();
    };
  }, [initialize, disconnect]);

  return (
    <div
      style={{ minBlockSize: "100dvh", inlineSize: "100%" }}
      className="grid grid-rows-[auto_1fr] bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
    >
      <header className="flex w-full flex-col gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-3">
        <ScenarioControls />
        <AbMetricsBar />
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

      <main className="grid w-full grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <PriorityQueue />
          <AlertsReview />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <SpatialTelemetryPanel />
        </div>
      </main>
    </div>
  );
}
