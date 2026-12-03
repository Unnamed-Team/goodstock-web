import { useId } from "react";
import type { ReactElement, RefObject, SyntheticEvent } from "react";

type ConfirmDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onClose: (event: SyntheticEvent<HTMLDialogElement>) => void;
};

export function ConfirmDialog({
  dialogRef,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancelar",
  onClose,
}: ConfirmDialogProps): ReactElement {
  const titleId = useId();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-6 text-[var(--ink-primary)] shadow-2xl"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 id={titleId} className="text-lg font-semibold">
            {title}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">{description}</p>
        </div>
        <form method="dialog" className="flex items-center justify-end gap-2">
          <button
            type="submit"
            value="cancel"
            autoFocus
            className="cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className="cursor-pointer rounded-lg bg-[var(--signal-critical)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
}
