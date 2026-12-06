import { useEffect, useId, useRef, type ReactElement } from "react";
import { CheckCircle2, Minus, Plus, Truck, X } from "lucide-react";
import Link from "next/link";
import type { ProductSpec, SkuInventoryState } from "../../services/api_client";
import { formatClp, ProductImageBox } from "./product_card";

export type AddedToCartDrawerProps = {
  product: ProductSpec | null;
  cartCount: number;
  subtotalClp: number;
  cartQtyBySku: Record<string, number>;
  companions: ProductSpec[];
  inventoryBySku: Record<string, SkuInventoryState>;
  onClose: () => void;
  onChangeQty: (skuId: string, qty: number) => void;
  onAddCompanion: (product: ProductSpec) => void;
};

export function AddedToCartDrawer({
  product,
  cartCount,
  subtotalClp,
  cartQtyBySku,
  companions,
  inventoryBySku,
  onClose,
  onChangeQty,
  onAddCompanion,
}: AddedToCartDrawerProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();
  const isOpen = product !== null;
  const productAvailable =
    product !== null
      ? (inventoryBySku[product.sku_id]?.available_online ?? product.initial_stock)
      : 0;
  const productQty = product !== null ? (cartQtyBySku[product.sku_id] ?? 0) : 0;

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
            className="size-5 shrink-0 text-[var(--state-ok)]"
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
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs font-medium text-[var(--ink-secondary)]">
                {product.brand}
              </p>
              <p className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--ink-primary)]">
                {product.name}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <p className="tabular-nums text-base font-bold tabular-nums text-[var(--ink-primary)]">
                  {formatClp(product.price_clp * Math.max(1, productQty))}
                </p>

                <div className="inline-flex h-8 items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] px-1">
                  <button
                    type="button"
                    aria-label={`Disminuir cantidad de ${product.name}`}
                    onClick={() => {
                      const next = productQty - 1;
                      onChangeQty(product.sku_id, next);
                      if (next <= 0) {
                        onClose();
                      }
                    }}
                    className="grid size-6 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
                  >
                    <Minus aria-hidden="true" className="size-3.5" />
                  </button>
                  <span className="min-w-7 text-center tabular-nums text-xs font-bold tabular-nums">
                    {productQty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Aumentar cantidad de ${product.name}`}
                    disabled={productQty >= productAvailable}
                    onClick={() => onChangeQty(product.sku_id, productQty + 1)}
                    className="grid size-6 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-elevated)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--ink-secondary)]">
                Subtotal ({cartCount} {cartCount === 1 ? "producto" : "productos"})
              </span>
              <span className="tabular-nums text-base font-bold tabular-nums text-[var(--ink-primary)]">
                {formatClp(subtotalClp)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
              <Truck aria-hidden="true" className="size-3.5 shrink-0" />
              <span>Despacho a domicilio</span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <Link
              href="/tienda/carrito"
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
                    inventoryBySku[companion.sku_id]?.available_online ??
                    companion.initial_stock;
                  const companionQty = cartQtyBySku[companion.sku_id] ?? 0;
                  const outOfStock = available <= 0;
                  return (
                    <article
                      key={companion.sku_id}
                      className={`flex flex-col justify-between gap-2.5 rounded-xl border bg-[var(--surface-canvas)] p-2.5 transition-colors ${
                        companionQty > 0
                          ? "border-[var(--cuadra-accent)]/60"
                          : "border-[var(--border-subtle)]"
                      }`}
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
                          <p className="tabular-nums text-sm font-bold tabular-nums text-[var(--ink-primary)]">
                            {formatClp(companion.price_clp)}
                          </p>
                          <p className="line-clamp-2 text-xs font-medium leading-snug text-[var(--ink-primary)]">
                            {companion.name}
                          </p>
                        </div>
                      </div>
                      {outOfStock ? (
                        <button
                          type="button"
                          disabled
                          className="inline-flex h-8 w-full cursor-not-allowed items-center justify-center rounded-full bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--ink-muted)]"
                        >
                          Agotado
                        </button>
                      ) : companionQty > 0 ? (
                        <div className="inline-flex h-8 w-full items-center justify-between rounded-full border border-[var(--cuadra-accent)] bg-[var(--cuadra-accent-soft)] px-1">
                          <button
                            type="button"
                            aria-label={`Disminuir ${companion.name}`}
                            onClick={() => onChangeQty(companion.sku_id, companionQty - 1)}
                            className="grid size-6 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-panel)]"
                          >
                            <Minus aria-hidden="true" className="size-3.5" />
                          </button>
                          <span className="tabular-nums text-xs font-bold tabular-nums text-[var(--ink-primary)]">
                            {companionQty} en carrito
                          </span>
                          <button
                            type="button"
                            aria-label={`Agregar otra unidad de ${companion.name}`}
                            disabled={companionQty >= available}
                            onClick={() => onChangeQty(companion.sku_id, companionQty + 1)}
                            className="grid size-6 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-panel)] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus aria-hidden="true" className="size-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddCompanion(companion)}
                          className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1 rounded-full bg-[var(--cuadra-accent)] px-3 text-xs font-semibold text-[var(--cuadra-accent-ink)] transition-colors hover:bg-[var(--cuadra-accent-hover)]"
                        >
                          <Plus aria-hidden="true" className="size-3.5" />
                          <span>Agregar</span>
                        </button>
                      )}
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
