import type { ReactElement } from "react";
import { Check, Eye, ShieldAlert, X } from "lucide-react";
import { formatAisle } from "../../lib/format_aisle";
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
  isLead: boolean;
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
  RETURNED_TO_SHELF: { label: "Devuelto a góndola", color: "var(--state-ok)" },
  DISMISSED: { label: "Descartado", color: "var(--ink-muted)" },
};

const timeFormatter = new Intl.DateTimeFormat("es-CL", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function AlertCard({
  alert,
  aisleLabel,
  isSubmitting,
  isActionBlocked,
  isLead,
  onReview,
}: AlertCardProps): ReactElement {
  const statusMeta = ALERT_STATUS_MAP[alert.status];
  const isPending = alert.status === "PENDING_REVIEW";

  const StatusIcon = isPending ? ShieldAlert : alert.status === "DISMISSED" ? X : Check;

  return (
    <li
      className={`flex flex-col gap-3 rounded-lg border bg-[var(--surface-panel)] p-4 sm:flex-row sm:items-center sm:justify-between ${
        isPending
          ? "border-[var(--border-strong)] border-l-8 border-l-[var(--attention)]"
          : "border-[var(--border-subtle)]"
      }`}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex items-center gap-1.5 text-sm font-bold" style={{ color: statusMeta.color }}>
          <StatusIcon aria-hidden="true" className="size-4 shrink-0" />
          {statusMeta.label}
        </p>
        <h2 className="text-lg font-bold leading-tight">{alert.product_name}</h2>
        <p className="font-bold">{formatAisle(aisleLabel)}</p>
        <p className="text-[var(--ink-secondary)]">
          {ALERT_KIND_LABELS[alert.alert_kind]}. {alert.message}
        </p>
        <p className="text-sm text-[var(--ink-muted)]">
          Diferencia de {alert.quantity} {alert.quantity === 1 ? "unidad" : "unidades"}, detectada a las{" "}
          {timeFormatter.format(new Date(alert.created_at_ms))}
        </p>
        {alert.resolution_note !== null && alert.resolution_note.length > 0 ? (
          <p className="rounded bg-[var(--surface-sunken)] px-2.5 py-1.5 text-sm text-[var(--ink-secondary)]">
            Nota: {alert.resolution_note}
          </p>
        ) : null}
      </div>

      {isPending ? (
        <button
          type="button"
          onClick={() => onReview(alert)}
          disabled={isActionBlocked}
          className={`btn shrink-0 ${isLead ? "btn-primary" : "btn-secondary"}`}
        >
          <Eye aria-hidden="true" className="size-4" />
          {isSubmitting ? "Guardando…" : "Revisar"}
        </button>
      ) : null}
    </li>
  );
}
