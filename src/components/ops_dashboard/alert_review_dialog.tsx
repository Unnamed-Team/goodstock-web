import { useId } from "react";
import type { ChangeEvent, ReactElement, RefObject, SyntheticEvent } from "react";
import type { ReconciliationAlert } from "../../services/api_client";
import { formatAisle } from "../../lib/format_aisle";
import { ALERT_KIND_LABELS } from "./alert_card";

type AlertReviewDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  activeAlert: ReconciliationAlert | null;
  aisleLabel: string;
  note: string;
  canConfirmReturn?: boolean;
  canApproveAdjustment?: boolean;
  canDismiss?: boolean;
  onNoteChange: (note: string) => void;
  onClose: (event: SyntheticEvent<HTMLDialogElement>) => void;
};

export function AlertReviewDialog({
  dialogRef,
  activeAlert,
  aisleLabel,
  note,
  canConfirmReturn = true,
  canApproveAdjustment = true,
  canDismiss = true,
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
      <div className="flex flex-col gap-4 overflow-y-auto p-5">
        <div className="flex flex-col gap-1.5">
          <h2 id={dialogTitleId} className="text-xl font-bold">
            Verificar diferencia
          </h2>
          {activeAlert !== null ? (
            <div className="flex flex-col gap-1 text-[var(--ink-secondary)]">
              <p className="font-bold text-[var(--ink-primary)]">{activeAlert.product_name}</p>
              <p className="font-bold text-[var(--ink-primary)]">{formatAisle(aisleLabel)}</p>
              <p>{activeAlert.message}</p>
              <p className="text-sm text-[var(--ink-muted)]">
                {ALERT_KIND_LABELS[activeAlert.alert_kind]}, {activeAlert.quantity}{" "}
                {activeAlert.quantity === 1 ? "unidad" : "unidades"}
              </p>
            </div>
          ) : null}
        </div>

        <form method="dialog" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={noteInputId} className="text-sm font-bold">
              Nota (opcional)
            </label>
            <textarea
              id={noteInputId}
              rows={3}
              value={note}
              onChange={handleInputChange}
              placeholder="Ej.: lo revisé en la góndola"
              className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-2 text-base"
            />
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="submit"
              value="MARK_RETURNED"
              disabled={!canConfirmReturn}
              className="btn btn-primary"
            >
              Confirmar retorno a góndola
            </button>
            <button
              type="submit"
              value="APPROVE_ADJUSTMENT"
              disabled={!canApproveAdjustment}
              title={!canApproveAdjustment ? "Disponible solo para Supervisor activo" : undefined}
              className="btn btn-secondary"
            >
              <span>Corregir stock del sistema</span>
              {!canApproveAdjustment ? (
                <span className="text-xs font-normal text-[var(--ink-muted)]">
                  (Solo Supervisor)
                </span>
              ) : null}
            </button>
            <div className="flex justify-between gap-2">
              <button
                type="submit"
                value="DISMISS"
                disabled={!canDismiss}
                title={!canDismiss ? "Disponible solo para Supervisor activo" : undefined}
                className="btn btn-quiet"
              >
                <span>Descartar alerta</span>
                {!canDismiss ? (
                  <span className="text-xs font-normal text-[var(--ink-muted)]">
                    (Solo Supervisor)
                  </span>
                ) : null}
              </button>
              <button type="submit" value="cancel" autoFocus className="btn btn-quiet">
                Cancelar
              </button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
  );
}
