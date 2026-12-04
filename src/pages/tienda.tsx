import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import { createEnvironment } from "../scene3d";
import type { EnvironmentHandle, InteractionZone } from "../scene3d";
import { createPlayerController } from "../scene3d/player/createPlayerController";
import type { MovementDirection, PlayerControllerHandle } from "../scene3d/player/createPlayerController";
import { emitPlayerEvent, onPlayerEvent } from "../scene3d/player/playerEvents";
import { scaleShelfUnits, selectRepresentativeBays } from "../services/spatial_projection";
import { SIMULATOR_SCENARIO, useStoreSimulator } from "../stores/store_simulator";

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
const primaryButton = "min-h-11 w-full rounded-lg bg-[var(--brand-green)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-green-ink)] hover:brightness-95 active:brightness-90 disabled:opacity-50";
const secondaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2 text-sm font-medium hover:bg-[var(--surface-elevated)]";
const directions = [
  { key: "ArrowLeft", label: "Mover a la izquierda", Icon: ArrowLeft },
  { key: "ArrowUp", label: "Mover hacia arriba", Icon: ArrowUp },
  { key: "ArrowDown", label: "Mover hacia abajo", Icon: ArrowDown },
  { key: "ArrowRight", label: "Mover a la derecha", Icon: ArrowRight },
] as const satisfies readonly { key: MovementDirection; label: string; Icon: typeof ArrowUp }[];

export function TiendaPage(): ReactElement {
  const products = useGoodStockStore((state) => state.products);
  const inventory = useGoodStockStore((state) => state.inventoryBySku);
  const anchors = useGoodStockStore((state) => state.anchors);
  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const errorBanner = useGoodStockStore((state) => state.errorBanner);
  const switchScenario = useGoodStockStore((state) => state.switchScenario);
  const initialize = useGoodStockStore((state) => state.initialize);
  const { cart, receipt, command, busy, notice, error, addProduct, removeProduct, clearCart, retry } =
    useStoreSimulator();
  const bays = useMemo(() => selectRepresentativeBays(products), [products]);
  const cameraByBay = useMemo((): Record<string, string> => {
    const mapping: Record<string, string> = {};
    if (anchors !== null) {
      for (const bay of anchors.bays) {
        mapping[bay.bay_id] = bay.camera_id;
      }
    }
    return mapping;
  }, [anchors]);
  const [activeZone, setActiveZone] = useState<InteractionZone | null>(null);
  const [sceneError, setSceneError] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const environmentRef = useRef<EnvironmentHandle | null>(null);
  const playerRef = useRef<PlayerControllerHandle | null>(null);

  useEffect(() => onPlayerEvent((event) => {
    const state = useGoodStockStore.getState();
    if (state.scenarioId !== SIMULATOR_SCENARIO || state.connectionStatus !== "live" || state.pendingAction !== null) {
      return;
    }
    const simulator = useStoreSimulator.getState();
    if (event.type === "CHECKOUT_REQUESTED") {
      void simulator.pay(event.id);
      return;
    }
    if (event.sku === null) return;
    const product = state.productsBySku[event.sku];
    const cameraId = state.anchors?.bays.find((bay) => bay.bay_id === product?.bay_id)?.camera_id;
    if (product && cameraId !== undefined && (state.inventoryBySku[event.sku]?.observed_shelf_stock ?? 0) > 0) {
      void simulator.addProduct(product, event.id, cameraId);
    }
  }), []);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || bays.length === 0 || scenarioId !== SIMULATOR_SCENARIO) return;

    const currentInventory = useGoodStockStore.getState().inventoryBySku;
    const quantities: Record<string, number> = {};
    for (const { product } of bays) {
      const observed = currentInventory[product.sku_id]?.observed_shelf_stock ?? product.initial_stock;
      quantities[product.sku_id] = scaleShelfUnits(observed, product.shelf_capacity);
    }

    let scene: EnvironmentHandle | null = null;
    setActiveZone(null);
    try {
      scene = createEnvironment({
        catalog: bays.map(({ environmentProduct }) => environmentProduct),
        quantities,
        storeName: "Cuadra",
        fixedCamera: true,
      });
      scene.mount(container);
      setSceneError(false);
    } catch {
      scene?.dispose();
      setSceneError(true);
      return;
    }

    const player = createPlayerController(scene, {
      onZoneChange: setActiveZone,
      onPickup: (sku) => { emitPlayerEvent("PRODUCT_REMOVED", sku); },
      onCheckout: () => { emitPlayerEvent("CHECKOUT_REQUESTED", null); },
    });
    environmentRef.current = scene;
    playerRef.current = player;
    const carrying = useStoreSimulator.getState().cart.length > 0;
    player.setCarrying(carrying);
    scene.setCheckoutHighlighted(carrying);
    const environment = scene;
    return (): void => {
      player.dispose();
      environment.dispose();
      environmentRef.current = null;
      playerRef.current = null;
    };
  }, [bays, scenarioId]);

  const units = cart.reduce((sum, line) => sum + line.quantity, 0);
  useEffect(() => {
    playerRef.current?.setCarrying(units > 0);
    environmentRef.current?.setCheckoutHighlighted(units > 0);
  }, [units]);

  useEffect(() => {
    const scene = environmentRef.current;
    if (scene === null) return;
    for (const { product } of bays) {
      const stock = inventory[product.sku_id];
      if (stock === undefined) continue;
      scene.setObservedCount(product.sku_id, scaleShelfUnits(stock.observed_shelf_stock, product.shelf_capacity));
    }
  }, [bays, inventory, scenarioId]);

  const inSimulation = scenarioId === SIMULATOR_SCENARIO;
  const connected = inSimulation && connectionStatus === "live";
  const catalogError = inSimulation && bays.length === 0 && errorBanner !== null;
  const sceneReady = inSimulation && bays.length > 0 && !sceneError;
  const isCheckout = activeZone?.kind === "checkout";
  const activeProduct = activeZone?.kind === "bay"
    ? products.find((product) => product.sku_id === activeZone.sku)
    : undefined;
  const inStock = activeProduct !== undefined && (inventory[activeProduct.sku_id]?.observed_shelf_stock ?? 0) > 0;
  const hasCamera = activeProduct !== undefined && anchors?.bays.some(({ bay_id }) => bay_id === activeProduct.bay_id);
  const disabled = !connected || !sceneReady || pendingAction !== null || busy || command !== null;
  const subtotal = cart.reduce((sum, { product, quantity }) => sum + quantity * product.price_clp, 0);
  const receiptTotal = receipt?.lines.reduce((sum, { product, quantity }) => sum + quantity * product.price_clp, 0) ?? 0;

  return (
    <main className="min-h-dvh bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-3 lg:px-6">
        <h1 className="font-display text-xl font-semibold">Tienda Cuadra</h1>
        <Link to={APP_ROUTES.reposiciones} className={secondaryButton}>
          <ArrowLeft aria-hidden="true" className="size-4" /> Panel de reposiciones
        </Link>
      </header>

      <div className="mx-auto grid max-w-[100rem] items-start gap-4 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)]">
        <section aria-label="Supermercado 3D" className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
          <div className="relative h-[clamp(15rem,47dvh,30rem)] overflow-hidden rounded-t-xl bg-[var(--surface-elevated)] lg:h-[calc(100dvh-12rem)] lg:min-h-96">
            <div ref={containerRef} className="size-full" />
            {!sceneReady && (
              <div className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-[var(--ink-secondary)]">
                {sceneError && inSimulation ? "Activa WebGL en tu navegador para abrir la tienda 3D."
                  : !inSimulation ? "Abre la tienda para iniciar tu compra."
                  : catalogError ? "La tienda no pudo cargar el catálogo."
                  : "Cargando la tienda…"}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-3 py-2 sm:px-4">
            <span className="text-sm text-[var(--ink-secondary)]">Muévete con WASD o las flechas.</span>
            <div role="group" aria-label="Mover personaje" className="flex flex-wrap gap-1.5">
              {directions.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-label={label}
                  disabled={!sceneReady}
                  className="grid size-11 touch-none place-items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] hover:bg-[var(--surface-elevated)] active:bg-[var(--surface-sunken)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40"
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    playerRef.current?.beginMovement(event.pointerId, key);
                  }}
                  onPointerUp={(event) => playerRef.current?.endMovement(event.pointerId)}
                  onPointerCancel={(event) => playerRef.current?.endMovement(event.pointerId)}
                  onLostPointerCapture={(event) => playerRef.current?.endMovement(event.pointerId)}
                  onClick={(event) => {
                    if (event.detail === 0) playerRef.current?.step(key);
                  }}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside aria-label="Compra" className="min-w-0 space-y-3">
          {!inSimulation && (
            <button type="button" className={primaryButton} onClick={() => void switchScenario(SIMULATOR_SCENARIO)}>
              Entrar a la tienda
            </button>
          )}
          {inSimulation && (!connected || catalogError) && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 text-sm">
              <p role="status">{catalogError ? "Vuelve a conectar para cargar los productos." : "Conectando con la tienda…"}</p>
              {errorBanner !== null && (
                <button type="button" className={`${secondaryButton} mt-2`} onClick={() => void initialize()}>
                  Reconectar
                </button>
              )}
            </div>
          )}

          {sceneReady && (!isCheckout || receipt === null || units > 0) && (
            <section aria-labelledby="purchase-action" className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
              {isCheckout ? (
                <>
                  <h2 id="purchase-action" className="font-display text-lg font-semibold">Caja</h2>
                  {units > 0 ? (
                    <button
                      type="button"
                      className={primaryButton}
                      disabled={disabled}
                      onClick={() => { emitPlayerEvent("CHECKOUT_REQUESTED", null); }}
                    >
                      Pagar {clp.format(subtotal)}
                    </button>
                  ) : <p className="text-sm text-[var(--ink-secondary)]">Agrega un producto para pagar.</p>}
                </>
              ) : activeProduct ? (
                <>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="purchase-action" className="font-display text-lg font-semibold">{activeProduct.name}</h2>
                    <p className="shrink-0 font-semibold">{clp.format(activeProduct.price_clp)}</p>
                  </div>
                  <button
                    type="button"
                    className={primaryButton}
                    disabled={disabled || !inStock || !hasCamera}
                    onClick={() => { emitPlayerEvent("PRODUCT_REMOVED", activeProduct.sku_id); }}
                  >
                    {inStock ? "Agregar al carrito" : "Agotado"}
                  </button>
                </>
              ) : (
                <>
                  <h2 id="purchase-action" className="font-display text-lg font-semibold">
                    {units > 0 ? "Ve a la caja" : "Elige un producto"}
                  </h2>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    {units > 0 ? "Camina hasta la zona amarilla para pagar." : "Acércate a la góndola de colores para ver un producto."}
                  </p>
                </>
              )}
              {(isCheckout && units > 0 || activeProduct) && (
                <p className="text-xs text-[var(--ink-secondary)]">Atajo de teclado <kbd className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono">E</kbd></p>
              )}
            </section>
          )}

          {(receipt === null || units > 0) && (
            <section className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                  <ShoppingCart aria-hidden="true" className="size-5" /> Carrito ({units})
                </h2>
                {units > 0 ? (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void clearCart(crypto.randomUUID(), cameraByBay)}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--signal-critical)] disabled:opacity-40"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    <span>Vaciar</span>
                  </button>
                ) : null}
              </div>
              {units === 0 ? <p className="text-sm text-[var(--ink-secondary)]">Tu carrito está vacío.</p> : (
                <>
                  <ul className="space-y-2.5 text-sm">
                    {cart.map(({ product, quantity }) => {
                      const cameraId = cameraByBay[product.bay_id];
                      const shelfStock = inventory[product.sku_id]?.observed_shelf_stock ?? 0;
                      const canIncrement = !disabled && cameraId !== undefined && shelfStock > 0;
                      const canReturn = !disabled && cameraId !== undefined;
                      return (
                        <li key={product.sku_id} className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium leading-snug">{product.name}</span>
                            <span className="shrink-0 font-mono text-xs font-semibold tabular-nums">
                              {clp.format(product.price_clp * quantity)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Devolver una unidad de ${product.name}`}
                                disabled={!canReturn}
                                onClick={() => {
                                  if (cameraId !== undefined) {
                                    void removeProduct(product, crypto.randomUUID(), cameraId, 1);
                                  }
                                }}
                                className="grid size-8 cursor-pointer place-items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] hover:bg-[var(--surface-elevated)] disabled:opacity-40"
                              >
                                <Minus aria-hidden="true" className="size-3.5" />
                              </button>
                              <span className="min-w-6 text-center font-mono text-xs font-semibold tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`Agregar otra unidad de ${product.name}`}
                                disabled={!canIncrement}
                                onClick={() => {
                                  if (cameraId !== undefined) {
                                    void addProduct(product, crypto.randomUUID(), cameraId);
                                  }
                                }}
                                className="grid size-8 cursor-pointer place-items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] hover:bg-[var(--surface-elevated)] disabled:opacity-40"
                              >
                                <Plus aria-hidden="true" className="size-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label={`Quitar ${product.name} del carrito`}
                              disabled={!canReturn}
                              onClick={() => {
                                if (cameraId !== undefined) {
                                  void removeProduct(product, crypto.randomUUID(), cameraId, quantity);
                                }
                              }}
                              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-xs text-[var(--ink-secondary)] hover:text-[var(--signal-critical)] disabled:opacity-40"
                            >
                              <Trash2 aria-hidden="true" className="size-3.5" />
                              <span>Devolver</span>
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="flex justify-between border-t border-[var(--border-subtle)] pt-3 text-sm font-semibold">
                    <span>Subtotal</span><span className="tabular-nums">{clp.format(subtotal)}</span>
                  </p>
                  {!isCheckout && activeProduct && <p className="text-sm text-[var(--ink-secondary)]">Cuando termines, ve a la caja amarilla.</p>}
                </>
              )}
            </section>
          )}

          {receipt && (
            <section className="space-y-3 rounded-xl border border-[var(--brand-green-border)] bg-[var(--surface-panel)] p-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Check aria-hidden="true" className="size-5 text-[var(--brand-green-text)]" /> Comprobante de compra
              </h2>
              <ul className="space-y-2 text-sm">
                {receipt.lines.map(({ product, quantity }) => (
                  <li key={product.sku_id} className="flex justify-between gap-2">
                    <span>{quantity} × {product.name}</span>
                    <span className="shrink-0 tabular-nums">{clp.format(quantity * product.price_clp)}</span>
                  </li>
                ))}
              </ul>
              <p className="flex justify-between border-t border-[var(--border-subtle)] pt-3 font-semibold">
                <span>Total pagado</span><span className="tabular-nums">{clp.format(receiptTotal)}</span>
              </p>
            </section>
          )}

          <div className="space-y-2 px-1 text-sm">
            <p role="status" className="text-[var(--brand-green-text)]">{busy ? "Procesando…" : notice}</p>
            <p role="alert" className="text-[var(--signal-amber)]">{error}</p>
            {command !== null && !busy && (
              <button type="button" className={secondaryButton} disabled={!connected} onClick={() => void retry()}>
                Reintentar
              </button>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
