import { useMemo, type ReactElement } from "react";
import { ArrowRight, Pause, Play, ShieldAlert } from "lucide-react";
import { Link } from "react-router";
import { PriorityQueue } from "../components/ops_dashboard/priority_queue";
import { SpatialTelemetryPanel } from "../components/ops_dashboard/spatial_telemetry_panel";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import { SIMULATOR_SCENARIO } from "../stores/store_simulator";

export function ReposicionesPage(): ReactElement {
  const alerts = useGoodStockStore((state) => state.alerts);
  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const settings = useGoodStockStore((state) => state.settings);
  const connected = useGoodStockStore((state) => state.connectionStatus === "live");
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const saveSettings = useGoodStockStore((state) => state.saveSettings);
  const simulationSettings = settings?.scenario_id === SIMULATOR_SCENARIO ? settings : null;
  const automatic = simulationSettings?.shopper_sim_enabled ?? false;
  const canToggle = connected && simulationSettings !== null && pendingAction === null;
  const saving = pendingAction === "save_settings";

  const toggleAutomatic = (): void => {
    if (!canToggle) return;
    void saveSettings({
      scenario_id: SIMULATOR_SCENARIO,
      reconciliation_window_seconds: simulationSettings.reconciliation_window_seconds,
      low_confidence_threshold: simulationSettings.low_confidence_threshold,
      shopper_sim_enabled: !automatic,
    });
  };

  const pendingAlerts = useMemo(
    () => alerts.filter((alert) => alert.status === "PENDING_REVIEW").length,
    [alerts],
  );

  return (
    <div className="flex flex-col gap-4">
      {scenarioId === SIMULATOR_SCENARIO && (
        <section aria-labelledby="automatic-shopping-heading" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="automatic-shopping-heading" className="text-base font-semibold">Compras automáticas</h2>
              <span role="status" className={`rounded-full px-2 py-0.5 text-xs font-medium ${automatic ? "bg-[var(--brand-green)]/15 text-[var(--brand-green-text)]" : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"}`}>
                {!connected || simulationSettings === null ? "Esperando conexión" : automatic ? "En marcha" : "En pausa"}
              </span>
            </div>
            <p id="automatic-shopping-description" className="text-sm text-[var(--ink-secondary)]">
              Los clientes simulados compran y cambian el stock. Las reposiciones las envías tú.
            </p>
          </div>
          <button
            type="button"
            aria-disabled={!canToggle}
            aria-describedby="automatic-shopping-description"
            onClick={toggleAutomatic}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3.5 text-sm font-semibold aria-disabled:opacity-50 ${automatic ? "border-[var(--border-subtle)] hover:bg-[var(--surface-elevated)]" : "border-[var(--brand-green-border)] bg-[var(--brand-green)] text-[var(--brand-green-ink)] hover:brightness-95"}`}
          >
            {automatic ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
            {saving ? (automatic ? "Pausando…" : "Iniciando…") : automatic ? "Pausar compras automáticas" : "Iniciar compras automáticas"}
          </button>
        </section>
      )}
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
            to={APP_ROUTES.alertas}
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
