import { useEffect, useId, useRef, type ReactElement } from "react";
import { CheckCircle2, Plus, Store, Truck, X } from "lucide-react";
import { Link } from "react-router";
import type { ProductSpec, SkuInventoryState } from "../../services/api_client";
import { formatClp, ProductImageBox } from "./product_card";

export type AddedToCartDrawerProps = {
  product: ProductSpec | null;
  fulfillmentMode: "pickup" | "delivery";
  cartCount: number;
  subtotalClp: number;
  companions: ProductSpec[];
  inventoryBySku: Record<string, SkuInventoryState>;
  onClose: () => void;
  onAddCompanion: (product: ProductSpec) => void;
};

export function AddedToCartDrawer({
  product,
  fulfillmentMode,
  cartCount,
  subtotalClp,
  companions,
  inventoryBySku,
  onClose,
  onAddCompanion,
}: AddedToCartDrawerProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();
  const isOpen = product !== null;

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

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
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
        <div className="flex items-center gap-2">
          <CheckCircle2
            aria-hidden="true"
            className="size-5 shrink-0 text-[var(--brand-green)]"
          />
          <h1
            id={titleId}
            className="font-display text-lg font-bold tracking-tight text-[var(--ink-primary)]"
          >
            Agregado al carrito
          </h1>
        </div>
        <button
          type="button"
          autoFocus
          aria-label="Cerrar panel"
          onClick={onClose}
          className="grid size-9 cursor-pointer place-items-center rounded-full border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      {product !== null ? (
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
          <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5">
            <ProductImageBox
              imageUrl={product.image_url}
              alt={product.name}
              className="size-20 shrink-0"
              paddingClassName="p-2"
              iconClassName="size-7 text-zinc-400"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-medium text-[var(--ink-secondary)]">
                {product.brand}
              </p>
              <p className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--ink-primary)]">
                {product.name}
              </p>
              <p className="font-mono text-base font-bold tabular-nums text-[var(--ink-primary)]">
                {formatClp(product.price_clp)}
              </p>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--ink-secondary)]">
                Subtotal ({cartCount} {cartCount === 1 ? "producto" : "productos"})
              </span>
              <span className="font-mono text-base font-bold tabular-nums text-[var(--ink-primary)]">
                {formatClp(subtotalClp)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
              {fulfillmentMode === "pickup" ? (
                <Store aria-hidden="true" className="size-3.5 shrink-0" />
              ) : (
                <Truck aria-hidden="true" className="size-3.5 shrink-0" />
              )}
              <span>
                {fulfillmentMode === "pickup"
                  ? "Retiro en tienda · Sucursal Centro"
                  : "Despacho a domicilio"}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <Link
              to="/tienda/carrito"
              onClick={onClose}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--cuadra-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--cuadra-accent-ink)] transition-colors hover:bg-[var(--cuadra-accent-hover)]"
            >
              Ver carrito y pagar
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-transparent px-5 py-2.5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
            >
              Seguir comprando
            </button>
          </div>

          {companions.length > 0 ? (
            <section
              aria-label="Frecuentemente llevados juntos"
              className="space-y-3 border-t border-[var(--border-subtle)] pt-5"
            >
              <h2 className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                Frecuentemente llevados juntos
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {companions.map((companion) => {
                  const available =
                    inventoryBySku[companion.sku_id]?.available_online ?? 0;
                  const outOfStock = available <= 0;
                  return (
                    <article
                      key={companion.sku_id}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-2.5"
                    >
                      <div className="space-y-2">
                        <ProductImageBox
                          imageUrl={companion.image_url}
                          alt={companion.name}
                          className="aspect-square w-full"
                          paddingClassName="p-2.5"
                          iconClassName="size-6 text-zinc-400"
                        />
                        <div className="space-y-0.5">
                          <p className="font-mono text-sm font-bold tabular-nums text-[var(--ink-primary)]">
                            {formatClp(companion.price_clp)}
                          </p>
                          <p className="line-clamp-2 text-xs font-medium leading-snug text-[var(--ink-primary)]">
                            {companion.name}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onAddCompanion(companion)}
                        className={`inline-flex h-8 w-full items-center justify-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
                          outOfStock
                            ? "cursor-not-allowed bg-[var(--surface-elevated)] text-[var(--ink-muted)]"
                            : "cursor-pointer bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
                        }`}
                      >
                        {outOfStock ? (
                          <span>Agotado</span>
                        ) : (
                          <>
                            <Plus aria-hidden="true" className="size-3.5" />
                            <span>Agregar</span>
                          </>
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
