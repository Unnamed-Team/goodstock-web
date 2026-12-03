import { useCallback } from "react";
import type { ReactElement } from "react";
import { Link } from "react-router";
import {
  Camera,
  Code2,
  ExternalLink,
  Flame,
  Ghost,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  X,
} from "lucide-react";
import { useOpsUi } from "../../context/ops_ui_context";
import type { ScenarioId } from "../../gen/contracts";
import { useNativeDialog } from "../../hooks/use_native_dialog";
import { useGoodStockStore } from "../../lib/ws_store";
import { ConfirmDialog } from "../ui/confirm_dialog";

export function DevToolsFab(): ReactElement {
  const {
    state: uiState,
    setThemeMode,
    toggleDevMenu,
    setDevMenuOpen,
  } = useOpsUi();

  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);
  const lastSeq = useGoodStockStore((state) => state.lastSeq);
  const metrics = useGoodStockStore((state) => state.metrics);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const switchScenario = useGoodStockStore((state) => state.switchScenario);
  const triggerRushHour = useGoodStockStore((state) => state.triggerRushHour);
  const injectPhantomStock = useGoodStockStore((state) => state.injectPhantomStock);
  const resetScenario = useGoodStockStore((state) => state.resetScenario);

  const handleConfirmReset = useCallback(
    (outcome: string): void => {
      if (outcome === "confirm") {
        void resetScenario();
      }
    },
    [resetScenario],
  );

  const { dialogRef, openDialog, handleDialogClose } =
    useNativeDialog(handleConfirmReset);

  const isBusy = pendingAction !== null;
  const scenarioLabel =
    scenarioId === "sim_lider" ? "Simulación de tienda" : "Cámara en vivo";

  const handleOpenResetDialog = (): void => {
    setDevMenuOpen(false);
    openDialog();
  };

  const handleScenarioSwitch = (target: ScenarioId): void => {
    if (target === scenarioId || isBusy) {
      return;
    }
    void switchScenario(target);
  };

  const statusText =
    connectionStatus === "live"
      ? "Conectado"
      : connectionStatus === "reconnecting"
        ? "Reconectando"
        : connectionStatus === "connecting"
          ? "Conectando"
          : "Sin conexión";

  return (
    <>
      <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-2.5">
        {uiState.devMenuOpen ? (
          <div
            role="region"
            aria-label="Opciones de desarrollo"
            className="flex w-72 flex-col gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                <Code2 className="size-4 text-[var(--brand-green-text)]" />
                <span>Herramientas dev</span>
              </div>
              <button
                type="button"
                onClick={() => setDevMenuOpen(false)}
                aria-label="Cerrar herramientas dev"
                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)]"
              >
                <X className="size-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                Apariencia
              </span>
              <div
                role="group"
                aria-label="Selector de tema"
                className="grid grid-cols-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-0.5 text-xs"
              >
                <button
                  type="button"
                  aria-pressed={uiState.themeMode === "light"}
                  onClick={() => setThemeMode("light")}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md px-2 py-1 font-medium transition-colors ${
                    uiState.themeMode === "light"
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <Sun className="size-3.5" />
                  <span>Claro</span>
                </button>
                <button
                  type="button"
                  aria-pressed={uiState.themeMode === "dark"}
                  onClick={() => setThemeMode("dark")}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md px-2 py-1 font-medium transition-colors ${
                    uiState.themeMode === "dark"
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <Moon className="size-3.5" />
                  <span>Oscuro</span>
                </button>
                <button
                  type="button"
                  aria-pressed={uiState.themeMode === "system"}
                  onClick={() => setThemeMode("system")}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md px-2 py-1 font-medium transition-colors ${
                    uiState.themeMode === "system"
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <Monitor className="size-3.5" />
                  <span>Auto</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                Origen de datos
              </span>
              <div
                role="group"
                aria-label="Selector de origen"
                className="grid grid-cols-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-0.5 text-xs"
              >
                <button
                  type="button"
                  aria-pressed={scenarioId === "sim_lider"}
                  disabled={isBusy}
                  onClick={() => handleScenarioSwitch("sim_lider")}
                  className={`cursor-pointer rounded-md px-2 py-1.5 font-medium transition-colors disabled:opacity-50 ${
                    scenarioId === "sim_lider"
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  Simulación
                </button>
                <button
                  type="button"
                  aria-pressed={scenarioId === "live_camera"}
                  disabled={isBusy}
                  onClick={() => handleScenarioSwitch("live_camera")}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md px-2 py-1.5 font-medium transition-colors disabled:opacity-50 ${
                    scenarioId === "live_camera"
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <Camera className="size-3.5" />
                  <span>Cámara</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  void triggerRushHour();
                  setDevMenuOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--brand-green-border)] bg-[var(--brand-green)] px-3 py-2 text-xs font-semibold text-[var(--brand-green-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <Flame className="size-4 shrink-0" />
                <span>
                  {pendingAction === "simulate_rush"
                    ? "Simulando hora punta..."
                    : "Hora punta viernes 19:00"}
                </span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  void injectPhantomStock();
                  setDevMenuOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-elevated)] disabled:opacity-50"
              >
                <Ghost className="size-4 shrink-0 text-[var(--ink-secondary)]" />
                <span>Inyectar stock fantasma</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleOpenResetDialog}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--signal-critical)]/40 bg-[var(--signal-critical)]/10 px-3 py-2 text-xs font-medium text-[var(--signal-critical)] transition-colors hover:bg-[var(--signal-critical)]/20 disabled:opacity-50"
              >
                <RotateCcw className="size-4 shrink-0" />
                <span>Reiniciar escenario</span>
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--ink-secondary)]">
              <span className="font-mono">
                {statusText} · #{lastSeq}
                {metrics !== null ? ` · ${metrics.engine_latency_ms.toFixed(1)} ms` : ""}
              </span>
              <Link
                to="/tienda"
                onClick={() => setDevMenuOpen(false)}
                className="inline-flex items-center gap-1 font-semibold text-[var(--brand-green-text)] hover:underline"
              >
                <span>Tienda</span>
                <ExternalLink className="size-3" />
              </Link>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={toggleDevMenu}
          aria-expanded={uiState.devMenuOpen}
          aria-label="Opciones de desarrollo"
          className="inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-xl transition-transform hover:scale-105 active:scale-95"
        >
          {uiState.devMenuOpen ? <X className="size-5" /> : <Code2 className="size-5" />}
        </button>
      </div>

      <ConfirmDialog
        dialogRef={dialogRef}
        title={`Reiniciar ${scenarioLabel}`}
        description="Se restaurará el inventario inicial, se limpiarán las alertas pendientes y se reiniciarán las tareas de reposición de este modo."
        confirmLabel="Reiniciar escenario"
        onClose={handleDialogClose}
      />
    </>
  );
}
