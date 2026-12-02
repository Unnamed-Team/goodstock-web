import { useId, useRef } from "react";
import type { ReactElement, SyntheticEvent } from "react";
import { Link } from "react-router";
import {
  Camera,
  Flame,
  Ghost,
  Radio,
  RotateCcw,
  Smartphone,
  Store,
  X,
} from "lucide-react";
import type { ScenarioId } from "../../gen/contracts";
import type { ConnectionStatus } from "../../lib/ws_store";
import { useGoodStockStore } from "../../lib/ws_store";

type ConnectionPresentation = {
  label: string;
  color: string;
};

const CONNECTION_STATUS_MAP: Record<ConnectionStatus, ConnectionPresentation> = {
  live: { label: "En vivo", color: "var(--signal-emerald)" },
  reconnecting: { label: "Reconectando", color: "var(--signal-amber)" },
  connecting: { label: "Conectando", color: "var(--signal-cyan)" },
  offline: { label: "Sin conexión", color: "var(--signal-critical)" },
};

export function ScenarioControls(): ReactElement {
  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);
  const lastSeq = useGoodStockStore((state) => state.lastSeq);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const errorBanner = useGoodStockStore((state) => state.errorBanner);
  const switchScenario = useGoodStockStore((state) => state.switchScenario);
  const triggerRushHour = useGoodStockStore((state) => state.triggerRushHour);
  const injectPhantomStock = useGoodStockStore((state) => state.injectPhantomStock);
  const resetScenario = useGoodStockStore((state) => state.resetScenario);
  const clearError = useGoodStockStore((state) => state.clearError);

  const resetDialogRef = useRef<HTMLDialogElement | null>(null);
  const resetTitleId = useId();

  const statusMeta = CONNECTION_STATUS_MAP[connectionStatus];
  const isBusy = pendingAction !== null;
  const activeScenarioLabel =
    scenarioId === "sim_lider" ? "Simulación Lider" : "Webcam real";

  const handleScenarioSwitch = (nextScenario: ScenarioId): void => {
    if (nextScenario === scenarioId) {
      return;
    }
    void switchScenario(nextScenario);
  };

  const handleOpenResetDialog = (): void => {
    resetDialogRef.current?.showModal();
  };

  const handleResetDialogClose = (
    event: SyntheticEvent<HTMLDialogElement>,
  ): void => {
    const dialog = event.currentTarget;
    const outcome = dialog.returnValue;
    dialog.returnValue = "";
    if (outcome === "confirm") {
      void resetScenario();
    }
  };

  return (
    <header
      className="flex flex-col gap-3 rounded-xl border p-4"
      style={{
        backgroundColor: "var(--surface-panel)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex size-8 items-center justify-center rounded-lg font-display text-sm font-bold"
              style={{
                backgroundColor: "var(--accent-cobalt)",
                color: "var(--accent-cobalt-ink)",
              }}
              aria-hidden="true"
            >
              GS
            </span>
            <div>
              <h1
                className="text-lg font-bold leading-tight"
                style={{ color: "var(--ink-primary)" }}
              >
                GoodStock
              </h1>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Centro de control de góndola
              </p>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium"
            style={{
              backgroundColor: "var(--surface-elevated)",
              borderColor: "var(--border-subtle)",
              color: "var(--ink-primary)",
            }}
            aria-live="polite"
          >
            <Radio
              className="size-3.5"
              aria-hidden="true"
              style={{ color: statusMeta.color }}
            />
            <span>{statusMeta.label}</span>
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[11px]"
              style={{
                backgroundColor: "var(--surface-sunken)",
                color: "var(--ink-secondary)",
              }}
            >
              seq {lastSeq}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Selector de escenario"
            className="inline-flex rounded-lg border p-0.5"
            style={{
              backgroundColor: "var(--surface-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <button
              type="button"
              aria-pressed={scenarioId === "sim_lider"}
              onClick={() => handleScenarioSwitch("sim_lider")}
              disabled={isBusy}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              style={
                scenarioId === "sim_lider"
                  ? {
                      backgroundColor: "var(--accent-cobalt)",
                      color: "var(--accent-cobalt-ink)",
                    }
                  : {
                      backgroundColor: "transparent",
                      color: "var(--ink-secondary)",
                    }
              }
            >
              <Store className="size-3.5" aria-hidden="true" />
              Simulación Lider
            </button>
            <button
              type="button"
              aria-pressed={scenarioId === "live_camera"}
              onClick={() => handleScenarioSwitch("live_camera")}
              disabled={isBusy}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              style={
                scenarioId === "live_camera"
                  ? {
                      backgroundColor: "var(--accent-cobalt)",
                      color: "var(--accent-cobalt-ink)",
                    }
                  : {
                      backgroundColor: "transparent",
                      color: "var(--ink-secondary)",
                    }
              }
            >
              <Camera className="size-3.5" aria-hidden="true" />
              Webcam real
            </button>
          </div>

          <Link
            to="/tienda"
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium no-underline transition-colors"
            style={{
              backgroundColor: "var(--surface-elevated)",
              borderColor: "var(--border-strong)",
              color: "var(--ink-primary)",
            }}
          >
            <Smartphone className="size-3.5" aria-hidden="true" />
            Ver tienda móvil
          </Link>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void triggerRushHour();
            }}
            disabled={isBusy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              backgroundColor: "var(--accent-cobalt)",
              color: "var(--accent-cobalt-ink)",
            }}
          >
            <Flame className="size-3.5" aria-hidden="true" />
            {pendingAction === "simulate_rush"
              ? "Simulando hora punta..."
              : "Hora punta viernes 19:00"}
          </button>

          <button
            type="button"
            onClick={() => {
              void injectPhantomStock();
            }}
            disabled={isBusy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              backgroundColor: "var(--surface-elevated)",
              borderColor: "var(--border-strong)",
              color: "var(--ink-primary)",
            }}
          >
            <Ghost className="size-3.5" aria-hidden="true" style={{ color: "var(--signal-amber)" }} />
            {pendingAction?.startsWith("phantom:")
              ? "Inyectando stock fantasma..."
              : "Inyectar stock fantasma"}
          </button>
        </div>

        <button
          type="button"
          onClick={handleOpenResetDialog}
          disabled={isBusy}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
          style={{
            backgroundColor: "transparent",
            borderColor: "var(--border-strong)",
            color: "var(--ink-secondary)",
          }}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Reiniciar escenario
        </button>
      </div>

      {errorBanner !== null ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs"
          style={{
            backgroundColor: "color-mix(in srgb, var(--signal-critical) 10%, var(--surface-panel))",
            borderColor: "color-mix(in srgb, var(--signal-critical) 40%, var(--border-subtle))",
            color: "var(--ink-primary)",
          }}
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={clearError}
            aria-label="Cerrar aviso de error"
            className="inline-flex cursor-pointer items-center justify-center rounded p-1"
            style={{ color: "var(--ink-secondary)" }}
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <dialog
        ref={resetDialogRef}
        aria-labelledby={resetTitleId}
        onClose={handleResetDialogClose}
        className="m-auto w-full"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1.5">
            <h1
              id={resetTitleId}
              className="text-lg font-semibold"
              style={{ color: "var(--ink-primary)" }}
            >
              Restablecer escenario activo
            </h1>
            <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
              Esta acción reiniciará el inventario, las tareas de reposición, las alertas y las métricas A/B de{" "}
              <strong style={{ color: "var(--ink-primary)" }}>{activeScenarioLabel}</strong> a su estado inicial.
            </p>
          </div>

          <form method="dialog" className="flex flex-wrap justify-end gap-2">
            <button
              type="submit"
              value="cancel"
              autoFocus
              className="cursor-pointer rounded-lg border px-3.5 py-2 text-sm font-medium"
              style={{
                backgroundColor: "var(--surface-elevated)",
                borderColor: "var(--border-strong)",
                color: "var(--ink-primary)",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              value="confirm"
              className="cursor-pointer rounded-lg px-3.5 py-2 text-sm font-semibold"
              style={{
                backgroundColor: "var(--signal-critical)",
                color: "#ffffff",
              }}
            >
              Restablecer escenario
            </button>
          </form>
        </div>
      </dialog>
    </header>
  );
}
