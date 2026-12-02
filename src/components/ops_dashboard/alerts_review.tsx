import { useId, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactElement, SyntheticEvent } from "react";
import { ClipboardCheck, Clock, Eye, ShieldAlert } from "lucide-react";
import type {
  AlertKind,
  AlertStatus,
  HumanResolutionAction,
  ReconciliationAlert,
} from "../../gen/contracts";
import { useGoodStockStore } from "../../lib/ws_store";

type StatusPresentation = {
  label: string;
  color: string;
};

const ALERT_KIND_LABELS: Record<AlertKind, string> = {
  UNRECONCILED_REMOVAL_WINDOW: "Retiro sin conciliar en ventana operativa",
  LOW_CONFIDENCE_VISION: "Lectura visual con confianza reducida",
  PHANTOM_STOCK_DETECTED: "Desfase detectado entre ERP y góndola",
};

const ALERT_STATUS_MAP: Record<AlertStatus, StatusPresentation> = {
  PENDING_REVIEW: { label: "Pendiente de revisión", color: "var(--signal-amber)" },
  APPROVED_ADJUSTMENT: { label: "Ajuste contable aprobado", color: "var(--accent-cobalt)" },
  RETURNED_TO_SHELF: { label: "Retorno confirmado", color: "var(--signal-emerald)" },
  DISMISSED: { label: "Alerta descartada", color: "var(--ink-muted)" },
};

const timeFormatter = new Intl.DateTimeFormat("es-CL", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function formatTimestamp(ms: number): string {
  return timeFormatter.format(new Date(ms));
}

function isResolutionAction(value: string): value is HumanResolutionAction {
  return (
    value === "APPROVE_ADJUSTMENT" ||
    value === "MARK_RETURNED" ||
    value === "DISMISS"
  );
}

export function AlertsReview(): ReactElement {
  const alerts = useGoodStockStore((state) => state.alerts);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const reviewAlert = useGoodStockStore((state) => state.reviewAlert);

  const [activeAlert, setActiveAlert] = useState<ReconciliationAlert | null>(null);
  const [resolutionNote, setResolutionNote] = useState<string>("");

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogTitleId = useId();
  const noteInputId = useId();

  const sortedAlerts = useMemo(() => {
    return [...alerts].sort((a, b) => {
      const aPending = a.status === "PENDING_REVIEW" ? 0 : 1;
      const bPending = b.status === "PENDING_REVIEW" ? 0 : 1;
      if (aPending !== bPending) {
        return aPending - bPending;
      }
      return b.created_at_ms - a.created_at_ms;
    });
  }, [alerts]);

  const pendingCount = useMemo(
    () => alerts.filter((alert) => alert.status === "PENDING_REVIEW").length,
    [alerts],
  );

  const handleOpenReview = (alert: ReconciliationAlert): void => {
    setActiveAlert(alert);
    setResolutionNote("");
    dialogRef.current?.showModal();
  };

  const handleNoteChange = (event: ChangeEvent<HTMLTextAreaElement>): void => {
    setResolutionNote(event.currentTarget.value);
  };

  const handleDialogClose = (
    event: SyntheticEvent<HTMLDialogElement>,
  ): void => {
    const dialog = event.currentTarget;
    const outcome = dialog.returnValue;
    dialog.returnValue = "";

    const targetAlert = activeAlert;
    const noteText = resolutionNote.trim();
    setActiveAlert(null);
    setResolutionNote("");

    if (targetAlert !== null && isResolutionAction(outcome)) {
      void reviewAlert(targetAlert.alert_id, outcome, noteText);
    }
  };

  return (
    <section
      aria-label="Revisión de conciliación de inventario"
      className="flex flex-col gap-3 rounded-xl border p-4"
      style={{
        backgroundColor: "var(--surface-panel)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold" style={{ color: "var(--ink-primary)" }}>
            Revisión de conciliación
          </h2>
          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Discrepancias operativas que requieren validación humana antes de ajustar contabilidad
          </p>
        </div>
        <span
          className="rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium"
          style={{
            backgroundColor:
              pendingCount > 0
                ? "color-mix(in srgb, var(--signal-amber) 14%, transparent)"
                : "var(--surface-elevated)",
            borderColor:
              pendingCount > 0
                ? "color-mix(in srgb, var(--signal-amber) 40%, var(--border-subtle))"
                : "var(--border-subtle)",
            color: pendingCount > 0 ? "var(--signal-amber)" : "var(--ink-secondary)",
          }}
        >
          {pendingCount} {pendingCount === 1 ? "pendiente" : "pendientes"}
        </span>
      </div>

      {sortedAlerts.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center"
          style={{
            backgroundColor: "var(--surface-elevated)",
            borderColor: "var(--border-strong)",
          }}
        >
          <ClipboardCheck
            className="size-6"
            aria-hidden="true"
            style={{ color: "var(--signal-emerald)" }}
          />
          <p className="max-w-md text-sm" style={{ color: "var(--ink-secondary)" }}>
            Sin alertas de conciliación abiertas. El inventario observado coincide con los registros operativos.
          </p>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {sortedAlerts.map((alert) => {
            const statusMeta = ALERT_STATUS_MAP[alert.status];
            const isPending = alert.status === "PENDING_REVIEW";
            const isSubmitting = pendingAction === `alert:${alert.alert_id}`;
            const confidencePct = Math.round(alert.confidence * 100);

            return (
              <li
                key={alert.alert_id}
                className="flex flex-col gap-2.5 rounded-lg border p-3.5"
                style={{
                  backgroundColor: isPending
                    ? "var(--surface-elevated)"
                    : "var(--surface-panel)",
                  borderColor: isPending
                    ? "color-mix(in srgb, var(--signal-amber) 45%, var(--border-subtle))"
                    : "var(--border-subtle)",
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${statusMeta.color} 14%, transparent)`,
                          color: statusMeta.color,
                        }}
                      >
                        <ShieldAlert className="size-3.5" aria-hidden="true" />
                        {statusMeta.label}
                      </span>
                      <span className="text-xs font-medium" style={{ color: "var(--ink-secondary)" }}>
                        {ALERT_KIND_LABELS[alert.alert_kind]}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold" style={{ color: "var(--ink-primary)" }}>
                      {alert.product_name}
                    </h3>
                    <p className="text-xs" style={{ color: "var(--ink-secondary)" }}>
                      {alert.message}
                    </p>
                  </div>

                  {isPending ? (
                    <button
                      type="button"
                      onClick={() => handleOpenReview(alert)}
                      disabled={pendingAction !== null}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
                      style={{
                        backgroundColor: "var(--accent-cobalt)",
                        color: "var(--accent-cobalt-ink)",
                      }}
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      {isSubmitting ? "Guardando..." : "Revisar"}
                    </button>
                  ) : null}
                </div>

                <div
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2 text-xs"
                  style={{
                    borderColor: "var(--border-subtle)",
                    color: "var(--ink-muted)",
                  }}
                >
                  <span className="font-mono">Bahía {alert.bay_id}</span>
                  <span className="font-mono">Diferencia: {alert.quantity} u.</span>
                  <span className="font-mono">Confianza: {confidencePct}%</span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="size-3" aria-hidden="true" />
                    {formatTimestamp(alert.created_at_ms)}
                  </span>
                </div>

                {alert.resolution_note !== null && alert.resolution_note.length > 0 ? (
                  <p
                    className="rounded px-2.5 py-1.5 text-xs"
                    style={{
                      backgroundColor: "var(--surface-sunken)",
                      color: "var(--ink-secondary)",
                    }}
                  >
                    Nota registrada: {alert.resolution_note}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClose={handleDialogClose}
        className="m-auto w-full"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1.5">
            <h1
              id={dialogTitleId}
              className="text-lg font-semibold"
              style={{ color: "var(--ink-primary)" }}
            >
              Revisar discrepancia de inventario
            </h1>
            {activeAlert !== null ? (
              <div className="flex flex-col gap-1 text-sm" style={{ color: "var(--ink-secondary)" }}>
                <p className="font-medium" style={{ color: "var(--ink-primary)" }}>
                  {activeAlert.product_name} · Bahía {activeAlert.bay_id}
                </p>
                <p>{activeAlert.message}</p>
                <p className="font-mono text-xs" style={{ color: "var(--ink-muted)" }}>
                  {ALERT_KIND_LABELS[activeAlert.alert_kind]} · {activeAlert.quantity} u. · Confianza{" "}
                  {Math.round(activeAlert.confidence * 100)}%
                </p>
              </div>
            ) : null}
          </div>

          <form method="dialog" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={noteInputId}
                className="text-xs font-medium"
                style={{ color: "var(--ink-secondary)" }}
              >
                Nota operativa (opcional)
              </label>
              <textarea
                id={noteInputId}
                rows={3}
                value={resolutionNote}
                onChange={handleNoteChange}
                placeholder="Ej. Verificado físicamente en góndola junto al equipo de sala."
                className="w-full rounded-lg border px-3 py-2 text-sm"
                style={{
                  backgroundColor: "var(--surface-canvas)",
                  borderColor: "var(--border-strong)",
                  color: "var(--ink-primary)",
                }}
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="submit"
                value="cancel"
                autoFocus
                className="cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium"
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
                value="DISMISS"
                className="cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium"
                style={{
                  backgroundColor: "transparent",
                  borderColor: "var(--border-strong)",
                  color: "var(--ink-secondary)",
                }}
              >
                Descartar alerta
              </button>
              <button
                type="submit"
                value="MARK_RETURNED"
                className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--signal-emerald)",
                  color: "#ffffff",
                }}
              >
                Confirmar retorno a góndola
              </button>
              <button
                type="submit"
                value="APPROVE_ADJUSTMENT"
                className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--accent-cobalt)",
                  color: "var(--accent-cobalt-ink)",
                }}
              >
                Aprobar ajuste contable
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </section>
  );
}
