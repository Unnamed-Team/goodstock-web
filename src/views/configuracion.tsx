"use client";

import {
  useCallback,
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import {
  Activity,
  Camera,
  ChevronDown,
  Flame,
  FlaskConical,
  Ghost,
  Monitor,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sun,
} from "lucide-react";
import { ConfirmDialog } from "../components/ui/confirm_dialog";
import { useNativeDialog } from "../hooks/use_native_dialog";
import { useGoodStockStore } from "../lib/ws_store";
import type { ScenarioId, StoreSettings } from "../services/api_client";
import { useOpsUiStore } from "../stores/ops_ui_store";

type SettingsFormProps = {
  settings: StoreSettings;
  isBusy: boolean;
  onSave: (
    reconciliationWindowSeconds: number,
    lowConfidenceThreshold: number,
  ) => Promise<void>;
};

function StoreSettingsForm({ settings, isBusy, onSave }: SettingsFormProps): ReactElement {
  const [windowSeconds, setWindowSeconds] = useState(
    String(settings.reconciliation_window_seconds),
  );
  const [confidenceThreshold, setConfidenceThreshold] = useState(
    String(settings.low_confidence_threshold),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const parsedWindow = Math.min(3600, Math.max(5, Number(windowSeconds) || 60));
    const parsedConfidence = Math.min(0.99, Math.max(0.05, Number(confidenceThreshold) || 0.6));
    void onSave(parsedWindow, parsedConfidence);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-xs">
          <span className="font-medium text-[var(--ink-primary)]">
            Ventana de conciliación (segundos)
          </span>
          <input
            type="number"
            min={5}
            max={3600}
            value={windowSeconds}
            onChange={(event) => setWindowSeconds(event.target.value)}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 font-mono text-xs text-[var(--ink-primary)]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs">
          <span className="font-medium text-[var(--ink-primary)]">
            Umbral de confianza de cámaras (0.05 – 0.99)
          </span>
          <input
            type="number"
            step="0.01"
            min={0.05}
            max={0.99}
            value={confidenceThreshold}
            onChange={(event) => setConfidenceThreshold(event.target.value)}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 font-mono text-xs text-[var(--ink-primary)]"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isBusy}
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--brand-green-border)] bg-[var(--brand-green)] px-4 text-xs font-semibold text-[var(--brand-green-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Save className="size-3.5" />
          <span>Guardar parámetros</span>
        </button>
      </div>
    </form>
  );
}

export function ConfiguracionPage(): ReactElement {
  const themeMode = useOpsUiStore((state) => state.themeMode);
  const setThemeMode = useOpsUiStore((state) => state.setThemeMode);

  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const lastSeq = useGoodStockStore((state) => state.lastSeq);
  const settings = useGoodStockStore((state) => state.settings);
  const apiHealth = useGoodStockStore((state) => state.apiHealth);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const switchScenario = useGoodStockStore((state) => state.switchScenario);
  const saveSettings = useGoodStockStore((state) => state.saveSettings);
  const refreshApiHealth = useGoodStockStore((state) => state.refreshApiHealth);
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
  const liveCameraTooltipId = useId();

  useEffect(() => {
    void refreshApiHealth();
  }, [refreshApiHealth]);

  const isBusy = pendingAction !== null;
  const liveCameraConnected = apiHealth?.live_camera_connected ?? false;
  const liveCameraBlocked = !liveCameraConnected && scenarioId !== "live_camera";
  const automaticTrafficEnabled =
    settings?.scenario_id === "sim_lider" && settings.shopper_sim_enabled;

  const handleToggleAutomaticTraffic = (): void => {
    if (settings === null || isBusy) {
      return;
    }
    void saveSettings({
      scenario_id: scenarioId,
      reconciliation_window_seconds: settings.reconciliation_window_seconds,
      low_confidence_threshold: settings.low_confidence_threshold,
      shopper_sim_enabled: !settings.shopper_sim_enabled,
    });
  };

  const handleScenarioSwitch = (target: ScenarioId): void => {
    if (target === scenarioId || isBusy) {
      return;
    }
    if (target === "live_camera" && !liveCameraConnected) {
      return;
    }
    void switchScenario(target);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--ink-primary)]">
          Configuración y sistema
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Apariencia, modo de operación, parámetros de sala y estado del servicio.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Apariencia</h2>
          <div
            role="group"
            aria-label="Selector de tema"
            className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-1 text-xs"
          >
            {(
              [
                { id: "light", label: "Claro", icon: <Sun className="size-3.5" /> },
                { id: "dark", label: "Oscuro", icon: <Moon className="size-3.5" /> },
                { id: "system", label: "Sistema", icon: <Monitor className="size-3.5" /> },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={themeMode === option.id}
                onClick={() => setThemeMode(option.id)}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 font-medium transition-colors ${
                  themeMode === option.id
                    ? "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {option.icon}
                <span>{option.label}</span>
              </button>
            ))}
          </div>

          <h2 className="mt-2 text-sm font-semibold text-[var(--ink-primary)]">
            Modo de operación
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleScenarioSwitch("sim_lider")}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left font-medium transition-colors ${
                scenarioId === "sim_lider"
                  ? "border-[var(--brand-green-border)] bg-[var(--brand-green)]/12 text-[var(--ink-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)]"
              }`}
            >
              Sala principal
            </button>
            <div className="group relative">
              <button
                type="button"
                disabled={isBusy}
                aria-disabled={liveCameraBlocked || undefined}
                aria-describedby={liveCameraBlocked ? liveCameraTooltipId : undefined}
                onClick={() => handleScenarioSwitch("live_camera")}
                className={`inline-flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left font-medium transition-colors ${
                  scenarioId === "live_camera"
                    ? "cursor-pointer border-[var(--brand-green-border)] bg-[var(--brand-green)]/12 text-[var(--ink-primary)]"
                    : liveCameraBlocked
                      ? "cursor-default border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-muted)] opacity-50"
                      : "cursor-pointer border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)]"
                }`}
              >
                <Camera className="size-3.5 shrink-0" />
                <span>Cámara en vivo</span>
              </button>
              {liveCameraBlocked ? (
                <span
                  id={liveCameraTooltipId}
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-max max-w-56 -translate-x-1/2 rounded-md border border-[var(--border-strong)] bg-[var(--surface-panel)] px-2.5 py-1.5 text-center text-[11px] font-medium text-[var(--ink-secondary)] opacity-0 shadow-md transition-opacity [@media(hover:hover)_and_(pointer:fine)]:md:block [@media(hover:hover)_and_(pointer:fine)]:md:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:md:group-focus-within:opacity-100"
                >
                  Señal de cámara no disponible en este momento.
                </span>
              ) : null}
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <Activity className="size-4 text-[var(--brand-green-text)]" />
              Estado del servicio
            </h2>
            <button
              type="button"
              onClick={() => void refreshApiHealth()}
              className="cursor-pointer rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              Actualizar
            </button>
          </div>

          <dl className="grid grid-cols-3 gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 font-mono text-xs tabular-nums">
            <div>
              <dt className="text-[11px] text-[var(--ink-muted)]">Estado</dt>
              <dd className="font-semibold text-[var(--brand-green-text)]">
                {apiHealth !== null
                  ? apiHealth.status === "ok"
                    ? "En línea"
                    : apiHealth.status
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[var(--ink-muted)]">Tiempo activo</dt>
              <dd className="font-semibold text-[var(--ink-primary)]">
                {apiHealth !== null ? `${Math.round(apiHealth.uptime_ms / 1000)}s` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[var(--ink-muted)]">Actualizaciones</dt>
              <dd className="font-semibold text-[var(--ink-primary)]">{lastSeq}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
          Parámetros de control en sala
        </h2>
        {settings !== null ? (
          <StoreSettingsForm
            key={`${settings.scenario_id}:${settings.updated_at_ms}`}
            settings={settings}
            isBusy={isBusy}
            onSave={(reconciliationWindowSeconds, lowConfidenceThreshold) =>
              saveSettings({
                scenario_id: scenarioId,
                reconciliation_window_seconds: reconciliationWindowSeconds,
                low_confidence_threshold: lowConfidenceThreshold,
                shopper_sim_enabled: settings.shopper_sim_enabled,
              })
            }
          />
        ) : (
          <p className="text-xs text-[var(--ink-muted)]">Cargando configuración...</p>
        )}
      </section>

      <details className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 text-sm font-semibold text-[var(--ink-primary)]">
          <span className="flex items-center gap-2">
            <FlaskConical className="size-4 text-[var(--ink-secondary)]" />
            <span>Herramientas de pruebas y simulación</span>
          </span>
          <ChevronDown className="size-4 text-[var(--ink-secondary)] transition-transform group-open:rotate-180" />
        </summary>

        <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] p-4">
          {scenarioId === "sim_lider" && settings !== null ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    Tráfico automático de clientes
                  </p>
                  <span
                    role="status"
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      automaticTrafficEnabled
                        ? "bg-[var(--brand-green)]/15 text-[var(--brand-green-text)]"
                        : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {automaticTrafficEnabled ? "Activo" : "En pausa"}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  Simula retiros, devoluciones y compras en caja automáticamente.
                </p>
              </div>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleToggleAutomaticTraffic}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50 ${
                  automaticTrafficEnabled
                    ? "border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]"
                    : "border-[var(--brand-green-border)] bg-[var(--brand-green)] text-[var(--brand-green-ink)] hover:brightness-95"
                }`}
              >
                {automaticTrafficEnabled ? (
                  <Pause className="size-3.5" />
                ) : (
                  <Play className="size-3.5" />
                )}
                <span>{automaticTrafficEnabled ? "Pausar tráfico" : "Activar tráfico"}</span>
              </button>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void triggerRushHour()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] disabled:opacity-50"
            >
              <Flame className="size-3.5 text-[var(--signal-amber)]" />
              <span>Simular hora punta</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void injectPhantomStock()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] disabled:opacity-50"
            >
              <Ghost className="size-3.5 text-[var(--signal-critical)]" />
              <span>Simular diferencia de inventario</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={openDialog}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--signal-critical)]/40 bg-[var(--signal-critical)]/10 px-3 text-xs font-medium text-[var(--signal-critical)] hover:bg-[var(--signal-critical)]/20 disabled:opacity-50"
            >
              <RotateCcw className="size-3.5" />
              <span>Restablecer tienda de prueba</span>
            </button>
          </div>
        </div>
      </details>

      <ConfirmDialog
        dialogRef={dialogRef}
        brand="panel"
        tone="danger"
        badge="Acción destructiva"
        icon={<RotateCcw className="size-5" />}
        title="¿Restablecer tienda de prueba?"
        description="Se restablecerán el stock, las alertas pendientes y el historial de esta vista al estado inicial."
        confirmLabel="Sí, restablecer"
        cancelLabel="Cancelar"
        onClose={handleDialogClose}
      />
    </div>
  );
}
