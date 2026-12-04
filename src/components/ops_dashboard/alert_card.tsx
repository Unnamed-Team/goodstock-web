import type { ReactElement } from "react";
import { Clock, Eye, ShieldAlert } from "lucide-react";
import type { AlertKind, AlertStatus, ReconciliationAlert } from "../../services/api_client";

type StatusPresentation = {
  label: string;
  color: string;
};

type AlertCardProps = {
  alert: ReconciliationAlert;
  aisleLabel: string;
  isSubmitting: boolean;
  isActionBlocked: boolean;
  onReview: (alert: ReconciliationAlert) => void;
};

export const ALERT_KIND_LABELS: Record<AlertKind, string> = {
  UNRECONCILED_REMOVAL_WINDOW: "Diferencia pendiente de confirmar",
  LOW_CONFIDENCE_VISION: "Verificar conteo en góndola",
  PHANTOM_STOCK_DETECTED: "Diferencia entre sistema y góndola",
  MISPLACED_STOCK_DETECTED: "Producto fuera de su góndola",
};

const ALERT_STATUS_MAP: Record<AlertStatus, StatusPresentation> = {
  PENDING_REVIEW: { label: "Por verificar", color: "var(--signal-amber)" },
  APPROVED_ADJUSTMENT: { label: "Ajuste aplicado", color: "var(--ink-primary)" },
  RETURNED_TO_SHELF: { label: "Devuelto a góndola", color: "var(--brand-green-text)" },
  DISMISSED: { label: "Descartado", color: "var(--ink-muted)" },
};

const timeFormatter = new Intl.DateTimeFormat("es-CL", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export function AlertCard({
  alert,
  aisleLabel,
  isSubmitting,
  isActionBlocked,
  onReview,
}: AlertCardProps): ReactElement {
  const statusMeta = ALERT_STATUS_MAP[alert.status];
  const isPending = alert.status === "PENDING_REVIEW";

  return (
    <li
      className="flex flex-col gap-2.5 rounded-lg border p-3.5"
      style={{
        backgroundColor: isPending ? "var(--surface-elevated)" : "var(--surface-panel)",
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
            onClick={() => onReview(alert)}
            disabled={isActionBlocked}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-primary-ink)",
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
        <span>{aisleLabel}</span>
        <span>Diferencia: {alert.quantity} u.</span>
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3" aria-hidden="true" />
          {timeFormatter.format(new Date(alert.created_at_ms))}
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
}
