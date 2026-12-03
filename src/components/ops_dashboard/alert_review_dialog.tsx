import { useId } from "react";
import type { ChangeEvent, ReactElement, RefObject, SyntheticEvent } from "react";
import type { ReconciliationAlert } from "../../services/api_client";
import { ALERT_KIND_LABELS } from "./alert_card";

type AlertReviewDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  activeAlert: ReconciliationAlert | null;
  aisleLabel: string;
  note: string;
  onNoteChange: (note: string) => void;
  onClose: (event: SyntheticEvent<HTMLDialogElement>) => void;
};

export function AlertReviewDialog({
  dialogRef,
  activeAlert,
  aisleLabel,
  note,
  onNoteChange,
  onClose,
}: AlertReviewDialogProps): ReactElement {
  const dialogTitleId = useId();
  const noteInputId = useId();

  const handleInputChange = (event: ChangeEvent<HTMLTextAreaElement>): void => {
    onNoteChange(event.currentTarget.value);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={dialogTitleId}
      onClose={onClose}
      className="m-auto w-full"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <h1
            id={dialogTitleId}
            className="text-lg font-semibold"
            style={{ color: "var(--ink-primary)" }}
          >
            Verificar diferencia de inventario
          </h1>
          {activeAlert !== null ? (
            <div className="flex flex-col gap-1 text-sm" style={{ color: "var(--ink-secondary)" }}>
              <p className="font-medium" style={{ color: "var(--ink-primary)" }}>
                {activeAlert.product_name} · {aisleLabel}
              </p>
              <p>{activeAlert.message}</p>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                {ALERT_KIND_LABELS[activeAlert.alert_kind]} · {activeAlert.quantity} u.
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
              value={note}
              onChange={handleInputChange}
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
              Descartar
            </button>
            <button
              type="submit"
              value="MARK_RETURNED"
              className="cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{
                backgroundColor: "var(--brand-green)",
                borderColor: "var(--brand-green-border)",
                color: "var(--brand-green-ink)",
              }}
            >
              Confirmar retorno a góndola
            </button>
            <button
              type="submit"
              value="APPROVE_ADJUSTMENT"
              className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-ink)",
              }}
            >
              Aprobar ajuste
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
