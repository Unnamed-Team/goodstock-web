import { useMemo, type ReactElement } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { formatClp, ProductImageBox } from "../components/storefront/product_card";
import { StoreFooter } from "../components/storefront/store_footer";
import { StoreHeader } from "../components/storefront/store_header";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import { useStorefrontStore } from "../stores/storefront_store";

export function TiendaCarritoPage(): ReactElement {
  const navigate = useNavigate();

  const storeName = useGoodStockStore((state) => state.storeName);
  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const products = useGoodStockStore((state) => state.products);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);

  const items = useStorefrontStore((state) => state.items);
  const fulfillmentMode = useStorefrontStore((state) => state.fulfillmentMode);
  const selectedCategory = useStorefrontStore((state) => state.selectedCategory);
  const searchQuery = useStorefrontStore((state) => state.searchQuery);
  const dealsOnly = useStorefrontStore((state) => state.dealsOnly);
  const checkoutPhase = useStorefrontStore((state) => state.checkoutPhase);
  const lastOrder = useStorefrontStore((state) => state.lastOrder);
  const checkoutError = useStorefrontStore((state) => state.checkoutError);
  const unavailableSkus = useStorefrontStore((state) => state.unavailableSkus);

  const setQuantity = useStorefrontStore((state) => state.setQuantity);
  const removeItem = useStorefrontStore((state) => state.removeItem);
  const clearCart = useStorefrontStore((state) => state.clearCart);
  const setFulfillmentMode = useStorefrontStore((state) => state.setFulfillmentMode);
  const setSelectedCategory = useStorefrontStore((state) => state.setSelectedCategory);
  const setSearchQuery = useStorefrontStore((state) => state.setSearchQuery);
  const setDealsOnly = useStorefrontStore((state) => state.setDealsOnly);
  const submitOrder = useStorefrontStore((state) => state.submitOrder);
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

  const isSubmitting = checkoutPhase === "submitting";

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <StoreHeader
        storeName={storeName}
        categories={categories}
        selectedCategory={selectedCategory}
        dealsOnly={dealsOnly}
        searchQuery={searchQuery}
        fulfillmentMode={fulfillmentMode}
        cartCount={cartCount}
        onSelectCategory={(cat) => {
          setDealsOnly(false);
          setSelectedCategory(cat);
          void navigate(APP_ROUTES.tienda);
        }}
        onToggleDeals={() => {
          setSelectedCategory(null);
          setDealsOnly(true);
          void navigate(APP_ROUTES.tienda);
        }}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim().length > 0) {
            void navigate(APP_ROUTES.tienda);
          }
        }}
        onFulfillmentChange={setFulfillmentMode}
        onGoHome={() => {
          setSelectedCategory(null);
          setSearchQuery("");
          setDealsOnly(false);
          void navigate(APP_ROUTES.tienda);
        }}
      />

      <main className="mx-auto flex w-full max-w-[78rem] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Carrito
            </h1>
            <p className="font-mono text-sm tabular-nums text-[var(--ink-secondary)]">
              {formatClp(subtotalClp)} total estimado · {cartCount}{" "}
              {cartCount === 1 ? "producto" : "productos"}
            </p>
          </div>

          <Link
            to={APP_ROUTES.tienda}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            <span>Seguir comprando</span>
          </Link>
        </div>

        {checkoutPhase === "completed" && lastOrder !== null ? (
          <section
            role="status"
            className="flex flex-col gap-4 rounded-2xl border border-[var(--brand-green-border)]/50 bg-[var(--surface-panel)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-7 shrink-0 text-[var(--brand-green-text)]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                    Pedido confirmado
                  </h2>
                  <p className="font-mono text-xs text-[var(--ink-secondary)]">
                    Orden #{lastOrder.order_id} ·{" "}
                    {fulfillmentMode === "pickup"
                      ? "Retiro en Sucursal Centro"
                      : "Despacho a domicilio"}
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
              {lastOrder.results.map((line) => {
                const prod = productsBySku[line.sku_id];
                const linePrice = (prod?.price_clp ?? 0) * line.reserved_qty;
                return (
                  <li
                    key={line.sku_id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <span className="text-[var(--ink-primary)]">
                      {line.reserved_qty} × {prod?.name ?? line.sku_id}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatClp(linePrice)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center justify-between pt-1">
              <Link
                to={APP_ROUTES.tienda}
                onClick={resetOrderFeedback}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--cuadra-accent)] px-6 text-sm font-semibold text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
              >
                Volver a la tienda
              </Link>
              <p className="font-mono text-base font-bold tabular-nums">
                Total pagado:{" "}
                {formatClp(
                  lastOrder.results.reduce(
                    (sum, line) =>
                      sum + (productsBySku[line.sku_id]?.price_clp ?? 0) * line.reserved_qty,
                    0,
                  ),
                )}
              </p>
            </div>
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
              to={APP_ROUTES.tienda}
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
                  {fulfillmentMode === "pickup" ? (
                    <Store aria-hidden="true" className="size-4 text-[var(--cuadra-accent)]" />
                  ) : (
                    <Truck aria-hidden="true" className="size-4 text-[var(--cuadra-accent)]" />
                  )}
                  <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {fulfillmentMode === "pickup"
                      ? "Retiro en tienda · Sucursal Centro"
                      : "Despacho a domicilio · Hoy"}
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={clearCart}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--signal-critical)] disabled:opacity-50"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  <span>Vaciar carrito</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFulfillmentMode("pickup")}
                  className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    fulfillmentMode === "pickup"
                      ? "border-[var(--cuadra-accent)] bg-[var(--cuadra-accent-soft)] text-[var(--ink-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <Store aria-hidden="true" className="size-4" />
                  <span>Retiro en tienda (Gratis)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentMode("delivery")}
                  className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    fulfillmentMode === "delivery"
                      ? "border-[var(--cuadra-accent)] bg-[var(--cuadra-accent-soft)] text-[var(--ink-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <Truck aria-hidden="true" className="size-4" />
                  <span>Despacho hoy (Gratis)</span>
                </button>
              </div>

              <ul className="divide-y divide-[var(--border-subtle)]">
                {items.map(({ product, quantity }) => {
                  const available =
                    inventoryBySku[product.sku_id]?.available_online ?? product.initial_stock;
                  const isUnavailable = unavailableSet.has(product.sku_id) || available <= 0;
                  const exceedsStock = quantity > available;

                  return (
                    <li
                      key={product.sku_id}
                      className="flex flex-col gap-4 py-4 sm:flex-row sm:items-start sm:justify-between"
                    >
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
                          <p
                            className={`text-xs font-medium ${
                              isUnavailable || exceedsStock
                                ? "text-[var(--signal-critical)]"
                                : "text-[var(--ink-secondary)]"
                            }`}
                          >
                            {available <= 0
                              ? "Sin stock disponible en este momento"
                              : exceedsStock
                                ? `Solo quedan ${available} un. disponibles`
                                : fulfillmentMode === "pickup"
                                  ? `Listo para retiro hoy · ${available} disponibles`
                                  : `Despacho disponible hoy · ${available} disponibles`}
                          </p>

                          <div className="mt-1 flex items-center gap-2">
                            <div className="inline-flex h-9 items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-1">
                              <button
                                type="button"
                                aria-label={`Disminuir cantidad de ${product.name}`}
                                disabled={isSubmitting}
                                onClick={() => setQuantity(product.sku_id, quantity - 1)}
                                className="grid size-7 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] disabled:opacity-40"
                              >
                                <Minus aria-hidden="true" className="size-3.5" />
                              </button>
                              <span className="min-w-8 text-center font-mono text-xs font-bold tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`Aumentar cantidad de ${product.name}`}
                                disabled={isSubmitting || quantity >= available}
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
                          disabled={isSubmitting}
                          onClick={() => removeItem(product.sku_id)}
                          className="cursor-pointer rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--signal-critical)] disabled:opacity-40"
                        >
                          <X aria-hidden="true" className="size-4" />
                        </button>
                        <div className="text-right font-mono tabular-nums">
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
                <p className="font-mono text-lg font-bold tabular-nums text-[var(--ink-primary)]">
                  {formatClp(subtotalClp)}{" "}
                  <span className="font-sans text-xs font-normal text-[var(--ink-secondary)]">
                    · {cartCount} {cartCount === 1 ? "producto" : "productos"}
                  </span>
                </p>
              </div>

              <button
                type="button"
                disabled={isSubmitting || items.length === 0}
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
                    <dd className="font-mono font-medium tabular-nums text-[var(--ink-primary)]">
                      {formatClp(subtotalClp)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-[var(--ink-secondary)]">
                    <dt>{fulfillmentMode === "pickup" ? "Retiro en tienda" : "Despacho"}</dt>
                    <dd className="font-semibold text-[var(--ink-primary)]">Gratis</dd>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-sm font-bold text-[var(--ink-primary)]">
                    <dt>Total estimado</dt>
                    <dd className="font-mono tabular-nums">{formatClp(subtotalClp)}</dd>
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
