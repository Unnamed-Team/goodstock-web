import { useEffect, useId } from "react";
import type { ReactElement, ReactNode, RefObject, SyntheticEvent } from "react";
import { X } from "lucide-react";

export type ConfirmDialogBrand = "panel" | "storefront";
export type ConfirmDialogTone = "danger" | "accent" | "neutral";

export type ConfirmDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  brand?: ConfirmDialogBrand;
  tone?: ConfirmDialogTone;
  badge?: string;
  icon?: ReactNode;
  dismissible?: boolean;
  emphasizeCancel?: boolean;
  onClose: (event: SyntheticEvent<HTMLDialogElement>) => void;
};

export function ConfirmDialog({
  dialogRef,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancelar",
  brand = "panel",
  tone = "danger",
  badge,
  icon,
  dismissible = true,
  emphasizeCancel = false,
  onClose,
}: ConfirmDialogProps): ReactElement {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null || !dismissible || "closedBy" in HTMLDialogElement.prototype) {
      return;
    }

    let pressedOutside = false;
    const isOutside = (event: PointerEvent): boolean => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event: PointerEvent): void => {
      pressedOutside = event.target === dialog && isOutside(event);
    };

    const handlePointerUp = (event: PointerEvent): void => {
      if (pressedOutside && event.target === dialog && isOutside(event)) {
        dialog.close("");
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return (): void => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [dialogRef, dismissible]);

  const isStorefront = brand === "storefront";

  const iconContainerClass =
    tone === "danger"
      ? "bg-[var(--signal-critical)]/12 text-[var(--signal-critical)] ring-1 ring-[var(--signal-critical)]/25"
      : isStorefront
        ? "bg-[var(--cuadra-accent-soft)] text-[var(--cuadra-accent-text)] ring-1 ring-[var(--cuadra-accent)]/25"
        : tone === "accent"
          ? "bg-[var(--action-soft)] text-[var(--action-text)] ring-1 ring-[var(--action)]/25"
          : "bg-[var(--surface-elevated)] text-[var(--ink-primary)] ring-1 ring-[var(--border-subtle)]";

  const badgeClass =
    tone === "danger"
      ? "bg-[var(--signal-critical)]/12 text-[var(--signal-critical)]"
      : isStorefront
        ? "bg-[var(--cuadra-accent-soft)] text-[var(--cuadra-accent-text)]"
        : tone === "accent"
          ? "bg-[var(--action-soft)] text-[var(--action-text)]"
          : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)]";

  const radiusButtonClass = isStorefront ? "rounded-full" : "rounded-lg";

  const confirmButtonClass =
    tone === "danger"
      ? "bg-[var(--signal-critical)] text-white hover:opacity-90"
      : isStorefront
        ? "bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
        : tone === "accent"
          ? "bg-[var(--action)] text-[var(--action-ink)] hover:brightness-95"
          : "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] hover:opacity-90";

  const dialogAttributes: Record<string, string> = {
    closedby: dismissible ? "any" : "closerequest",
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onClose}
      {...dialogAttributes}
      className="m-auto w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-0 text-[var(--ink-primary)] shadow-2xl"
    >
      <form method="dialog" className="flex flex-col">
        <div className="flex items-start gap-4 px-6 pt-6 pb-5">
          {icon !== undefined ? (
            <div
              aria-hidden="true"
              className={`grid size-11 shrink-0 place-items-center ${
                isStorefront ? "rounded-full" : "rounded-xl"
              } ${iconContainerClass}`}
            >
              {icon}
            </div>
          ) : null}

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {badge !== undefined ? (
              <span
                className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeClass}`}
              >
                {badge}
              </span>
            ) : null}
            <h2
              id={titleId}
              className="font-display text-lg font-bold leading-snug text-[var(--ink-primary)]"
            >
              {title}
            </h2>
            <p
              id={descriptionId}
              className="text-sm leading-relaxed text-[var(--ink-secondary)]"
            >
              {description}
            </p>
          </div>

          <button
            type="submit"
            value="cancel"
            aria-label="Cerrar ventana"
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]/55 px-6 py-4">
          <button
            type="submit"
            value="cancel"
            autoFocus
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center px-4 text-sm transition-colors ${radiusButtonClass} ${
              emphasizeCancel
                ? "bg-[var(--action)] font-semibold text-[var(--action-ink)] hover:brightness-95"
                : "border border-[var(--border-strong)] bg-[var(--surface-panel)] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]"
            }`}
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center px-5 text-sm transition-colors ${radiusButtonClass} ${
              emphasizeCancel
                ? "border border-[var(--border-strong)] bg-[var(--surface-panel)] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]"
                : `font-semibold ${confirmButtonClass}`
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
