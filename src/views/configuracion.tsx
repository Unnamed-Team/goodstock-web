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
  Lock,
  Monitor,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { ConfirmDialog } from "../components/ui/confirm_dialog";
import { useNativeDialog } from "../hooks/use_native_dialog";
import { useOperatorAccess } from "../hooks/use_operator_access";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import type { ScenarioId, StoreSettings } from "../services/api_client";
import { useOpsUiStore } from "../stores/ops_ui_store";

type SettingsFormProps = {
  settings: StoreSettings;
  isBusy: boolean;
  canEdit: boolean;
  onSave: (
    reconciliationWindowSeconds: number,
    lowConfidenceThreshold: number,
  ) => Promise<void>;
};

function StoreSettingsForm({
  settings,
  isBusy,
  canEdit,
  onSave,
}: SettingsFormProps): ReactElement {
  const [windowSeconds, setWindowSeconds] = useState(
    String(settings.reconciliation_window_seconds),
  );
  const [confidenceThreshold, setConfidenceThreshold] = useState(
    String(settings.low_confidence_threshold),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!canEdit) {
      return;
    }
    const parsedWindow = Math.min(3600, Math.max(5, Number(windowSeconds) || 60));
    const parsedConfidence = Math.min(0.99, Math.max(0.05, Number(confidenceThreshold) || 0.6));
    void onSave(parsedWindow, parsedConfidence);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col justify-between gap-1.5">
          <span className="font-bold">
            Segundos de espera antes de alertar
          </span>
          <input
            type="number"
            min={5}
            max={3600}
            disabled={!canEdit}
            value={windowSeconds}
            onChange={(event) => setWindowSeconds(event.target.value)}
            className="min-h-12 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base disabled:cursor-not-allowed disabled:opacity-60"
          />
        </label>

        <label className="flex flex-col justify-between gap-1.5">
          <span className="font-bold">
            Confianza mínima de las cámaras, de 0.05 a 0.99
          </span>
          <input
            type="number"
            step="0.01"
            min={0.05}
            max={0.99}
            disabled={!canEdit}
            value={confidenceThreshold}
            onChange={(event) => setConfidenceThreshold(event.target.value)}
            className="min-h-12 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base disabled:cursor-not-allowed disabled:opacity-60"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isBusy || !canEdit}
          className="btn btn-primary"
        >
          <Save aria-hidden="true" className="size-4" />
          <span>Guardar cambios</span>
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
  const { can, isPaused } = useOperatorAccess();
  const canUpdateSettings = can("settings:update");
  const canSimulate = can("scenarios:simulate");
  const canResetScenario = can("scenarios:reset");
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
        <h1 className="text-2xl font-bold">Configuración</h1>
        <p className="text-[var(--ink-secondary)]">Apariencia, sala que estás viendo y ajustes de la tienda.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
          <h2 className="text-lg font-bold">Apariencia</h2>
          <div
            role="group"
            aria-label="Selector de tema"
            className="segmented"
          >
            {(
              [
                { id: "light", label: "Claro", icon: <Sun className="size-4" /> },
                { id: "dark", label: "Oscuro", icon: <Moon className="size-4" /> },
                { id: "system", label: "Sistema", icon: <Monitor className="size-4" /> },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={themeMode === option.id}
                onClick={() => setThemeMode(option.id)}
                className="segment inline-flex items-center justify-center gap-1.5"
              >
                {option.icon}
                <span>{option.label}</span>
              </button>
            ))}
          </div>

          <h2 className="mt-2 text-lg font-bold">
            Sala que estás viendo
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleScenarioSwitch("sim_lider")}
              className={`min-h-12 cursor-pointer rounded-md border-2 px-3 text-left font-bold ${
                scenarioId === "sim_lider"
                  ? "border-[var(--action)] bg-[var(--action-soft)] text-[var(--ink-primary)]"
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
                className={`inline-flex min-h-12 w-full items-center gap-2 rounded-md border-2 px-3 text-left font-bold ${
                  scenarioId === "live_camera"
                    ? "cursor-pointer border-[var(--action)] bg-[var(--action-soft)] text-[var(--ink-primary)]"
                    : liveCameraBlocked
                      ? "cursor-default border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-muted)] opacity-50"
                      : "cursor-pointer border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)]"
                }`}
              >
                <Camera className="size-4 shrink-0" />
                <span>Cámara en vivo</span>
              </button>
              {liveCameraBlocked ? (
                <span
                  id={liveCameraTooltipId}
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-max max-w-56 -translate-x-1/2 rounded-md border border-[var(--border-strong)] bg-[var(--surface-panel)] px-2.5 py-1.5 text-center text-sm font-medium text-[var(--ink-secondary)] opacity-0 shadow-md transition-opacity [@media(hover:hover)_and_(pointer:fine)]:md:block [@media(hover:hover)_and_(pointer:fine)]:md:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:md:group-focus-within:opacity-100"
                >
                  Señal de cámara no disponible en este momento.
                </span>
              ) : null}
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Activity className="size-4 text-[var(--state-ok)]" />
              Estado del servicio
            </h2>
            <button
              type="button"
              onClick={() => void refreshApiHealth()}
              className="btn btn-quiet"
            >
              Actualizar
            </button>
          </div>

          <dl className="grid grid-cols-3 gap-2 rounded-md bg-[var(--surface-elevated)] p-3 tabular-nums">
            <div>
              <dt className="text-sm text-[var(--ink-muted)]">Estado</dt>
              <dd className="font-semibold text-[var(--state-ok)]">
                {apiHealth !== null
                  ? apiHealth.status === "ok"
                    ? "En línea"
                    : apiHealth.status
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-[var(--ink-muted)]">Tiempo activo</dt>
              <dd className="font-semibold text-[var(--ink-primary)]">
                {apiHealth !== null ? `${Math.round(apiHealth.uptime_ms / 1000)} s` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-[var(--ink-muted)]">Actualizaciones</dt>
              <dd className="font-semibold text-[var(--ink-primary)]">{lastSeq}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
        <h2 className="text-lg font-bold">
          Ajustes de la tienda
        </h2>
        {!canUpdateSettings ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--ink-secondary)]">
            <span className="flex items-center gap-2">
              <Lock aria-hidden="true" className="size-4 shrink-0 text-[var(--ink-muted)]" />
              <span>
                {isPaused
                  ? "Turno en pausa. Reanuda tu turno en Sesión para modificar estos ajustes."
                  : "Solo un Supervisor activo puede modificar estos ajustes."}
              </span>
            </span>
            <Link
              href={APP_ROUTES.sesion}
              className="font-bold text-[var(--action-text)] underline underline-offset-4"
            >
              Ir a Sesión
            </Link>
          </div>
        ) : null}
        {settings !== null ? (
          <StoreSettingsForm
            key={`${settings.scenario_id}:${settings.updated_at_ms}`}
            settings={settings}
            isBusy={isBusy}
            canEdit={canUpdateSettings}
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
          <p className="text-[var(--ink-secondary)]">Cargando los ajustes. Si no aparecen, vuelve a cargar la página.</p>
        )}
      </section>

      <details className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 font-bold text-[var(--ink-primary)]">
          <span className="flex items-center gap-2">
            <FlaskConical className="size-4 text-[var(--ink-secondary)]" />
            <span>Herramientas de pruebas y simulación</span>
          </span>
          <ChevronDown className="size-4 text-[var(--ink-secondary)] transition-transform group-open:rotate-180" />
        </summary>

        <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] p-4">
          {!canUpdateSettings || !canSimulate || !canResetScenario ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--ink-secondary)]">
              <span className="flex items-center gap-2">
                <Lock aria-hidden="true" className="size-4 shrink-0 text-[var(--ink-muted)]" />
                <span>
                  {isPaused
                    ? "Turno en pausa. Reanuda el turno en Sesión para ejecutar pruebas."
                    : "Herramientas administrativas reservadas para un Supervisor activo."}
                </span>
              </span>
              <Link
                href={APP_ROUTES.sesion}
                className="font-bold text-[var(--action-text)] underline underline-offset-4"
              >
                Cambiar rol
              </Link>
            </div>
          ) : null}

          {scenarioId === "sim_lider" && settings !== null ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="font-bold">
                    Tráfico automático de clientes
                  </p>
                  <span
                    role="status"
                    className={`rounded-full px-2 py-0.5 text-sm font-medium ${
                      automaticTrafficEnabled
                        ? "bg-[var(--action-soft)] text-[var(--state-ok)]"
                        : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {automaticTrafficEnabled ? "Activo" : "En pausa"}
                  </span>
                </div>
                <p className="text-sm text-[var(--ink-muted)]">
                  Simula retiros, devoluciones y compras en caja automáticamente.
                </p>
              </div>
              <button
                type="button"
                disabled={isBusy || !canUpdateSettings}
                onClick={handleToggleAutomaticTraffic}
                className="btn btn-secondary"
              >
                {automaticTrafficEnabled ? (
                  <Pause className="size-4" />
                ) : (
                  <Play className="size-4" />
                )}
                <span>{automaticTrafficEnabled ? "Pausar tráfico" : "Activar tráfico"}</span>
              </button>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isBusy || !canSimulate}
              onClick={() => void triggerRushHour()}
              className="btn btn-secondary"
            >
              <Flame aria-hidden="true" className="size-4" />
              <span>Simular hora punta</span>
            </button>
            <button
              type="button"
              disabled={isBusy || !canSimulate}
              onClick={() => void injectPhantomStock()}
              className="btn btn-secondary"
            >
              <Ghost aria-hidden="true" className="size-4" />
              <span>Simular diferencia de inventario</span>
            </button>
            <button
              type="button"
              disabled={isBusy || !canResetScenario}
              onClick={openDialog}
              className="btn border-[var(--signal-critical)] text-[var(--signal-critical)] disabled:opacity-45"
            >
              <RotateCcw className="size-4" />
              <span>Restablecer tienda de prueba</span>
            </button>
          </div>
        </div>
      </details>

      <ConfirmDialog
        dialogRef={dialogRef}
        brand="panel"
        tone="danger"
        badge="No se puede deshacer"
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
