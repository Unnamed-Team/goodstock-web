import { useEffect, useId, useRef, useState, type ReactElement } from "react";
import { MapPin, Minus, Plus, Store, Truck, X } from "lucide-react";
import type { ProductSpec } from "../../services/api_client";
import { formatClp, ProductImageBox } from "./product_card";

export type ProductDetailDrawerProps = {
  product: ProductSpec | null;
  availableOnline: number;
  fulfillmentMode: "pickup" | "delivery";
  onClose: () => void;
  onAddWithQty: (product: ProductSpec, qty: number) => void;
};

type QuantitySelection = {
  skuId: string;
  qty: number;
};

export function ProductDetailDrawer({
  product,
  availableOnline,
  fulfillmentMode,
  onClose,
  onAddWithQty,
}: ProductDetailDrawerProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();
  const [selection, setSelection] = useState<QuantitySelection>({
    skuId: "",
    qty: 1,
  });

  const isOpen = product !== null;
  const currentSkuId = product?.sku_id ?? "";
  const rawQty = selection.skuId === currentSkuId ? selection.qty : 1;
  const maxQty = Math.max(1, availableOnline);
  const effectiveQty = Math.min(Math.max(1, rawQty), maxQty);
  const isOutOfStock = availableOnline <= 0;
  const isLowStock = availableOnline > 0 && availableOnline <= 4;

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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null || "closedBy" in HTMLDialogElement.prototype) {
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
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent): void => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return (): void => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const stockLabel = isOutOfStock
    ? "Agotado"
    : isLowStock
      ? `Últimas ${availableOnline} un. disponibles`
      : `Disponible · ${availableOnline} un. en línea`;

  const stockBadgeClass = isOutOfStock
    ? "border-[var(--signal-critical)]/40 bg-[var(--signal-critical)]/12 text-[var(--signal-critical)]"
    : isLowStock
      ? "border-[var(--cuadra-accent)]/40 bg-[var(--cuadra-accent-soft)] text-[var(--cuadra-accent)]"
      : "border-[var(--brand-green-border)]/40 bg-[var(--brand-green)]/12 text-[var(--brand-green-text)]";

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={product !== null ? titleId : undefined}
      aria-label={product === null ? "Detalle de producto" : undefined}
      onClose={() => {
        if (product !== null) {
          onCloseRef.current();
        }
      }}
      style={{
        margin: 0,
        marginInlineStart: "auto",
        insetBlock: 0,
        blockSize: "100dvh",
        maxBlockSize: "100dvh",
        inlineSize: "min(29rem, 100vw)",
        maxInlineSize: "100vw",
        borderRadius: 0,
        borderBlock: "none",
        borderInlineEnd: "none",
        borderInlineStart: "1px solid var(--border-subtle)",
        backgroundColor: "var(--surface-panel)",
        color: "var(--ink-primary)",
      }}
      className="shadow-2xl"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
        <span className="font-display text-sm font-semibold text-[var(--ink-secondary)]">
          Detalle de producto
        </span>
        <button
          type="button"
          autoFocus
          aria-label="Cerrar vista rápida"
          onClick={onClose}
          className="grid size-9 cursor-pointer place-items-center rounded-full border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      {product !== null ? (
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
          <ProductImageBox
            imageUrl={product.image_url}
            alt={product.name}
            className="aspect-square w-full rounded-2xl"
            paddingClassName="p-6"
            iconClassName="size-14 text-zinc-400"
          />

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                {product.brand}
              </span>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
                {product.category}
              </span>
            </div>

            <h1
              id={titleId}
              className="font-display text-2xl font-bold leading-tight tracking-tight text-[var(--ink-primary)]"
            >
              {product.name}
            </h1>

            <p className="font-mono text-3xl font-bold tracking-tight tabular-nums text-[var(--ink-primary)]">
              {formatClp(product.price_clp)}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-semibold tabular-nums ${stockBadgeClass}`}
              >
                {stockLabel}
              </span>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-xs text-[var(--ink-secondary)]">
            <div className="flex items-center gap-2">
              <MapPin aria-hidden="true" className="size-4 shrink-0 text-[var(--ink-muted)]" />
              <span>Ubicación en tienda: {product.aisle}</span>
            </div>
            <div className="flex items-center gap-2">
              {fulfillmentMode === "pickup" ? (
                <Store aria-hidden="true" className="size-4 shrink-0 text-[var(--ink-muted)]" />
              ) : (
                <Truck aria-hidden="true" className="size-4 shrink-0 text-[var(--ink-muted)]" />
              )}
              <span>
                {fulfillmentMode === "pickup"
                  ? "Disponible para retiro en tienda hoy"
                  : "Disponible para despacho a domicilio"}
              </span>
            </div>
          </div>

          <div className="mt-auto space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-[var(--ink-secondary)]">
                Cantidad
              </span>
              <div
                role="group"
                aria-label="Seleccionar cantidad"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-1.5"
              >
                <button
                  type="button"
                  aria-label="Disminuir cantidad"
                  disabled={isOutOfStock || effectiveQty <= 1}
                  onClick={() =>
                    setSelection({
                      skuId: product.sku_id,
                      qty: Math.max(1, effectiveQty - 1),
                    })
                  }
                  className="grid size-7 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-panel)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus aria-hidden="true" className="size-4" />
                </button>
                <span className="min-w-8 text-center font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                  {isOutOfStock ? 0 : effectiveQty}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar cantidad"
                  disabled={isOutOfStock || effectiveQty >= availableOnline}
                  onClick={() =>
                    setSelection({
                      skuId: product.sku_id,
                      qty: Math.min(availableOnline, effectiveQty + 1),
                    })
                  }
                  className="grid size-7 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-panel)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => onAddWithQty(product, effectiveQty)}
              className={`inline-flex min-h-12 w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
                isOutOfStock
                  ? "cursor-not-allowed border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-muted)]"
                  : "cursor-pointer bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
              }`}
            >
              {isOutOfStock
                ? "Agotado"
                : `Agregar al carrito · ${formatClp(product.price_clp * effectiveQty)}`}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
