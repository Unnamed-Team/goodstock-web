"use client";

import { useMemo, type ReactElement } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatClp, ProductImageBox } from "../components/storefront/product_card";
import { StoreFooter } from "../components/storefront/store_footer";
import { StoreHeader } from "../components/storefront/store_header";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import { useStorefrontStore } from "../stores/storefront_store";

export function TiendaCarritoPage(): ReactElement {
  const router = useRouter();

  const storeName = useGoodStockStore((state) => state.storeName);
  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const products = useGoodStockStore((state) => state.products);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);

  const items = useStorefrontStore((state) => state.items);
  const selectedCategory = useStorefrontStore((state) => state.selectedCategory);
  const searchQuery = useStorefrontStore((state) => state.searchQuery);
  const dealsOnly = useStorefrontStore((state) => state.dealsOnly);
  const checkoutPhase = useStorefrontStore((state) => state.checkoutPhase);
  const confirmedOrderId = useStorefrontStore((state) => state.confirmedOrderId);
  const confirmedLines = useStorefrontStore((state) => state.confirmedLines);
  const rescueOffersBySku = useStorefrontStore((state) => state.rescueOffersBySku);
  const acceptingSubstituteSku = useStorefrontStore(
    (state) => state.acceptingSubstituteSku,
  );
  const checkoutError = useStorefrontStore((state) => state.checkoutError);
  const unavailableSkus = useStorefrontStore((state) => state.unavailableSkus);

  const setQuantity = useStorefrontStore((state) => state.setQuantity);
  const removeItem = useStorefrontStore((state) => state.removeItem);
  const clearCart = useStorefrontStore((state) => state.clearCart);
  const setSelectedCategory = useStorefrontStore((state) => state.setSelectedCategory);
  const setSearchQuery = useStorefrontStore((state) => state.setSearchQuery);
  const setDealsOnly = useStorefrontStore((state) => state.setDealsOnly);
  const submitOrder = useStorefrontStore((state) => state.submitOrder);
  const acceptSubstitute = useStorefrontStore((state) => state.acceptSubstitute);
  const resetOrderFeedback = useStorefrontStore((state) => state.resetOrderFeedback);

  const categories = useMemo((): string[] => {
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const product of products) {
      if (!seen.has(product.category)) {
        seen.add(product.category);
        ordered.push(product.category);
      }
    }
    return ordered;
  }, [products]);

  const cartCount = useMemo(
    () => items.reduce((sum, line) => sum + line.quantity, 0),
    [items],
  );

  const subtotalClp = useMemo(
    () => items.reduce((sum, line) => sum + line.product.price_clp * line.quantity, 0),
    [items],
  );

  const unavailableSet = useMemo(() => new Set<string>(unavailableSkus), [unavailableSkus]);

  const confirmedTotalClp = useMemo(
    () => confirmedLines.reduce((sum, line) => sum + line.totalClp, 0),
    [confirmedLines],
  );

  const isSubmitting = checkoutPhase === "submitting";
  const isBusy = isSubmitting || acceptingSubstituteSku !== null;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <StoreHeader
        storeName={storeName}
        categories={categories}
        selectedCategory={selectedCategory}
        dealsOnly={dealsOnly}
        searchQuery={searchQuery}
        cartCount={cartCount}
        onSelectCategory={(cat) => {
          setDealsOnly(false);
          setSelectedCategory(cat);
          router.push(APP_ROUTES.tienda);
        }}
        onToggleDeals={() => {
          setSelectedCategory(null);
          setDealsOnly(true);
          router.push(APP_ROUTES.tienda);
        }}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim().length > 0) {
            router.push(APP_ROUTES.tienda);
          }
        }}
        onGoHome={() => {
          setSelectedCategory(null);
          setSearchQuery("");
          setDealsOnly(false);
          router.push(APP_ROUTES.tienda);
        }}
      />

      <main className="mx-auto flex w-full max-w-[78rem] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Carrito
            </h1>
            <p className="tabular-nums text-sm tabular-nums text-[var(--ink-secondary)]">
              {formatClp(subtotalClp)} total estimado · {cartCount}{" "}
              {cartCount === 1 ? "producto" : "productos"}
            </p>
          </div>

          <Link
            href={APP_ROUTES.tienda}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            <span>Seguir comprando</span>
          </Link>
        </div>

        {checkoutPhase === "completed" && confirmedLines.length > 0 ? (
          <section
            role="status"
            className="flex flex-col gap-4 rounded-2xl border border-[var(--state-ok)]/50 bg-[var(--surface-panel)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-7 shrink-0 text-[var(--state-ok)]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                    Pedido confirmado
                  </h2>
                  <p className="tabular-nums text-xs text-[var(--ink-secondary)]">
                    Orden #{confirmedOrderId ?? "confirmada"} · Despacho a domicilio
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetOrderFeedback}
                className="cursor-pointer rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                Cerrar comprobante
              </button>
            </div>

            <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4">
              {confirmedLines.map((line, index) => (
                <li
                  key={`${line.skuId}-${index}`}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <span className="flex items-center gap-2 text-[var(--ink-primary)]">
                    <span>
                      {line.quantity} × {line.name}
                    </span>
                    {line.isSubstitute ? (
                      <span className="rounded-full bg-[var(--cuadra-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--cuadra-accent)]">
                        Reemplazo
                      </span>
                    ) : null}
                  </span>
                  <span className="tabular-nums font-semibold tabular-nums">
                    {formatClp(line.totalClp)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between pt-1">
              <Link
                href={APP_ROUTES.tienda}
                onClick={resetOrderFeedback}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--cuadra-accent)] px-6 text-sm font-semibold text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
              >
                Volver a la tienda
              </Link>
              <p className="tabular-nums text-base font-bold tabular-nums">
                Total pagado: {formatClp(confirmedTotalClp)}
              </p>
            </div>
          </section>
        ) : null}

        {checkoutPhase !== "completed" && confirmedLines.length > 0 ? (
          <section
            aria-label="Productos ya reservados"
            className="flex flex-col gap-3 rounded-2xl border border-[var(--state-ok)]/45 bg-[var(--state-ok-soft)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-4 shrink-0 text-[var(--state-ok)]"
                />
                <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                  Ya reservados en orden #{confirmedOrderId ?? "parcial"}
                </h2>
              </div>
              <span className="tabular-nums text-xs font-bold tabular-nums text-[var(--ink-primary)]">
                {formatClp(confirmedTotalClp)} confirmados
              </span>
            </div>
            <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3.5">
              {confirmedLines.map((line, index) => (
                <li
                  key={`${line.skuId}-${index}`}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-[var(--ink-primary)]">
                    <span>
                      {line.quantity} × {line.name}
                    </span>
                    {line.isSubstitute ? (
                      <span className="rounded-full bg-[var(--cuadra-accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cuadra-accent)]">
                        Reemplazo
                      </span>
                    ) : null}
                  </span>
                  <span className="tabular-nums font-semibold tabular-nums">
                    {formatClp(line.totalClp)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {checkoutError !== null ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-[var(--signal-critical)]/40 bg-[var(--signal-critical)]/10 px-4 py-3 text-sm text-[var(--signal-critical)]"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <p className="flex-1 font-medium">{checkoutError}</p>
            <button
              type="button"
              aria-label="Cerrar alerta"
              onClick={resetOrderFeedback}
              className="cursor-pointer rounded p-1 hover:bg-[var(--surface-elevated)]"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        ) : null}

        {items.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-6 py-16 text-center">
            <div className="grid size-14 place-items-center rounded-full bg-[var(--surface-elevated)] text-[var(--ink-secondary)]">
              <ShoppingCart aria-hidden="true" className="size-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Tu carrito está vacío
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                Explora nuestros comestibles con stock disponible en tiempo real.
              </p>
            </div>
            <Link
              href={APP_ROUTES.tienda}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--cuadra-accent)] px-6 text-sm font-semibold text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
            >
              Explorar productos
            </Link>
          </section>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <section
              aria-label="Productos en tu carrito"
              className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-2">
                  <Truck aria-hidden="true" className="size-4 text-[var(--cuadra-accent)]" />
                  <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                    Despacho a domicilio · Hoy
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={clearCart}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--signal-critical)] disabled:opacity-50"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  <span>Vaciar carrito</span>
                </button>
              </div>

              <ul className="divide-y divide-[var(--border-subtle)]">
                {items.map(({ product, quantity }) => {
                  const available =
                    inventoryBySku[product.sku_id]?.available_online ?? product.initial_stock;
                  const isUnavailable = unavailableSet.has(product.sku_id) || available <= 0;
                  const exceedsStock = available > 0 && quantity > available;
                  const rescueOffer = rescueOffersBySku[product.sku_id] ?? null;
                  const substituteProduct =
                    rescueOffer !== null
                      ? (productsBySku[rescueOffer.substitute_sku_id] ?? null)
                      : null;
                  const isAcceptingThis = acceptingSubstituteSku === product.sku_id;

                  return (
                    <li
                      key={product.sku_id}
                      className="flex flex-col gap-3 py-4"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 flex-1 gap-4">
                          <div className="size-24 shrink-0 overflow-hidden rounded-xl">
                            <ProductImageBox imageUrl={product.image_url} alt={product.name} />
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                              {product.brand}
                            </p>
                            <p className="text-sm font-semibold leading-snug text-[var(--ink-primary)]">
                              {product.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <p
                                className={`text-xs font-medium ${
                                  isUnavailable || exceedsStock
                                    ? "text-[var(--signal-critical)]"
                                    : "text-[var(--ink-secondary)]"
                                }`}
                              >
                                {available <= 0
                                  ? "Agotado en este momento"
                                  : exceedsStock
                                    ? `Cantidad supera el stock disponible (${available} ${available === 1 ? "unidad" : "unidades"})`
                                    : available <= 5
                                      ? "Pocas unidades · Despacho hoy"
                                      : "Disponible · Despacho hoy"}
                              </p>
                              {exceedsStock ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setQuantity(product.sku_id, available)}
                                  className="cursor-pointer rounded-full border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-elevated)] disabled:opacity-50"
                                >
                                  Ajustar a {available}
                                </button>
                              ) : null}
                            </div>

                            <div className="mt-1 flex items-center gap-2">
                              <div className="inline-flex h-9 items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-1">
                                <button
                                  type="button"
                                  aria-label={`Disminuir cantidad de ${product.name}`}
                                  disabled={isBusy}
                                  onClick={() => setQuantity(product.sku_id, quantity - 1)}
                                  className="grid size-7 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] disabled:opacity-40"
                                >
                                  <Minus aria-hidden="true" className="size-3.5" />
                                </button>
                                <span className="min-w-8 text-center tabular-nums text-xs font-bold tabular-nums">
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Aumentar cantidad de ${product.name}`}
                                  disabled={isBusy || quantity >= available}
                                  onClick={() => setQuantity(product.sku_id, quantity + 1)}
                                  className="grid size-7 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] disabled:opacity-40"
                                >
                                  <Plus aria-hidden="true" className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                          <button
                            type="button"
                            aria-label={`Eliminar ${product.name}`}
                            disabled={isBusy}
                            onClick={() => removeItem(product.sku_id)}
                            className="cursor-pointer rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--signal-critical)] disabled:opacity-40"
                          >
                            <X aria-hidden="true" className="size-4" />
                          </button>
                          <div className="text-right tabular-nums tabular-nums">
                            <p className="text-base font-bold text-[var(--ink-primary)]">
                              {formatClp(product.price_clp * quantity)}
                            </p>
                            {quantity > 1 ? (
                              <p className="text-[11px] text-[var(--ink-muted)]">
                                {formatClp(product.price_clp)} c/u
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {rescueOffer !== null ? (
                        <div className="flex flex-col gap-3 rounded-xl border border-[var(--cuadra-accent)]/40 bg-[var(--cuadra-accent-soft)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div className="size-14 shrink-0 overflow-hidden rounded-lg">
                              <ProductImageBox
                                imageUrl={substituteProduct?.image_url ?? ""}
                                alt={rescueOffer.substitute_name}
                                paddingClassName="p-1.5"
                                iconClassName="size-6 text-zinc-400"
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--cuadra-accent)]">
                                  Reemplazo disponible
                                </span>
                                <span className="rounded-full bg-[var(--cuadra-accent)] px-2 py-0.5 tabular-nums text-[10px] font-bold text-[var(--cuadra-accent-ink)]">
                                  -{rescueOffer.discount_pct}%
                                </span>
                              </div>
                              <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                                {quantity} × {rescueOffer.substitute_name}
                              </p>
                              <p className="text-xs text-[var(--ink-secondary)]">
                                {rescueOffer.reason}
                              </p>
                              <div className="flex items-baseline gap-2 tabular-nums text-xs tabular-nums">
                                <span className="font-bold text-[var(--ink-primary)]">
                                  {formatClp(rescueOffer.discounted_price_clp)} c/u
                                </span>
                                {rescueOffer.original_price_clp > rescueOffer.discounted_price_clp ? (
                                  <span className="text-[11px] text-[var(--ink-muted)] line-through">
                                    {formatClp(rescueOffer.original_price_clp)}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void acceptSubstitute(product.sku_id, scenarioId)}
                              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--cuadra-accent)] px-4 text-xs font-semibold text-[var(--cuadra-accent-ink)] transition-colors hover:bg-[var(--cuadra-accent-hover)] disabled:opacity-50"
                            >
                              <RefreshCw aria-hidden="true" className="size-3.5" />
                              <span>
                                {isAcceptingThis ? "Confirmando…" : "Aceptar reemplazo"}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => removeItem(product.sku_id)}
                              className="inline-flex min-h-9 cursor-pointer items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-50"
                            >
                              Quitar
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>

            <aside
              aria-label="Resumen de compra"
              className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 lg:sticky lg:top-24"
            >
              <div className="flex flex-col gap-1">
                <p className="tabular-nums text-lg font-bold tabular-nums text-[var(--ink-primary)]">
                  {formatClp(subtotalClp)}{" "}
                  <span className="font-sans text-xs font-normal text-[var(--ink-secondary)]">
                    · {cartCount} {cartCount === 1 ? "producto" : "productos"}
                  </span>
                </p>
              </div>

              <button
                type="button"
                disabled={isBusy || items.length === 0}
                onClick={() => void submitOrder(scenarioId)}
                className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--cuadra-accent)] px-5 text-sm font-semibold text-[var(--cuadra-accent-ink)] transition-colors hover:bg-[var(--cuadra-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Lock aria-hidden="true" className="size-4" />
                <span>{isSubmitting ? "Procesando pago…" : "Pagar ahora"}</span>
              </button>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <h2 className="mb-3 text-sm font-semibold text-[var(--ink-primary)]">
                  Resumen del pedido
                </h2>
                <dl className="flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between text-[var(--ink-secondary)]">
                    <dt>Subtotal ({cartCount})</dt>
                    <dd className="tabular-nums font-medium tabular-nums text-[var(--ink-primary)]">
                      {formatClp(subtotalClp)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-[var(--ink-secondary)]">
                    <dt>Despacho</dt>
                    <dd className="font-semibold text-[var(--ink-primary)]">Gratis</dd>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-sm font-bold text-[var(--ink-primary)]">
                    <dt>Total estimado</dt>
                    <dd className="tabular-nums tabular-nums">{formatClp(subtotalClp)}</dd>
                  </div>
                </dl>
              </div>
            </aside>
          </div>
        )}
      </main>

      <StoreFooter />
    </div>
  );
}
