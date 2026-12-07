"use client";

import { useEffect, useId, useRef, useState, type ReactElement } from "react";
import { AlertTriangle } from "lucide-react";
import { GoodStockApiError, type ProductSpec } from "../../services/api_client";

export type ProductDeleteDialogProps = {
  product: ProductSpec | null;
  onClose: () => void;
  onConfirmDelete: (skuId: string) => Promise<void>;
};

export function ProductDeleteDialog({
  product,
  onClose,
  onConfirmDelete,
}: ProductDeleteDialogProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const titleId = useId();
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isOpen = product !== null;

  useEffect(() => {
    if (isOpen) {
      setDeleting(false);
      setErrorMsg(null);
    }
  }, [isOpen, product]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      return;
    }
    if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleConfirm = async (): Promise<void> => {
    if (product === null || deleting) {
      return;
    }
    setDeleting(true);
    setErrorMsg(null);
    try {
      await onConfirmDelete(product.sku_id);
      onClose();
    } catch (error: unknown) {
      if (error instanceof GoodStockApiError) {
        setErrorMsg(error.message);
      } else {
        setErrorMsg("No se pudo eliminar el producto. Intenta nuevamente.");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => {
        if (isOpen) {
          onCloseRef.current();
        }
      }}
      className="m-auto w-full max-w-md"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--signal-critical)]/12 text-[var(--signal-critical)]">
            <AlertTriangle aria-hidden="true" className="size-5" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-lg font-bold">
              Eliminar producto
            </h2>
            {product !== null ? (
              <p className="text-sm text-[var(--ink-secondary)]">
                Vas a quitar{" "}
                <strong className="text-[var(--ink-primary)]">{product.name}</strong>{" "}
                ({product.sku_id}) de la tienda y de los pasillos de esta sesión. Podrás restaurar
                el catálogo completo desde Configuración si lo necesitas.
              </p>
            ) : null}
          </div>
        </div>

        {errorMsg !== null ? (
          <p className="rounded bg-[var(--signal-critical)]/10 px-3 py-2 text-sm text-[var(--signal-critical)]">
            {errorMsg}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="btn btn-quiet"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => void handleConfirm()}
            className="btn border-transparent bg-[var(--signal-critical)] text-white hover:opacity-90"
          >
            {deleting ? "Eliminando..." : "Eliminar producto"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
