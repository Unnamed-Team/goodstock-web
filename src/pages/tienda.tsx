import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { ArrowLeft, ReceiptText, ShoppingCart } from "lucide-react";
import { Link } from "react-router";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import { createEnvironment } from "../scene3d";
import type { EnvironmentHandle, EnvironmentProduct, InteractionZone } from "../scene3d";
import { createPlayerController } from "../scene3d/player/createPlayerController";
import type { PlayerControllerHandle } from "../scene3d/player/createPlayerController";
import { emitPlayerEvent, onPlayerEvent } from "../scene3d/player/playerEvents";
import { scaleShelfUnits, selectRepresentativeBays } from "../services/spatial_projection";
import { SIMULATOR_SCENARIO, useStoreSimulator } from "../stores/store_simulator";

const FALLBACK_CATALOG: EnvironmentProduct[] = [
  { sku: "SKU-001", nombreCorto: "Leche", color: "#3B82F6", acento: "#DBEAFE", forma: "caja-alta", tamano: { ancho: 0.24, alto: 0.42, fondo: 0.24 } },
  { sku: "SKU-002", nombreCorto: "Cereal", color: "#F59E0B", acento: "#FEF3C7", forma: "caja-ancha", tamano: { ancho: 0.34, alto: 0.44, fondo: 0.18 } },
  { sku: "SKU-003", nombreCorto: "Café", color: "#78350F", acento: "#FDE68A", forma: "cilindro", tamano: { ancho: 0.24, alto: 0.36, fondo: 0.24 } },
  { sku: "SKU-004", nombreCorto: "Jugo", color: "#EA580C", acento: "#FFEDD5", forma: "cilindro", tamano: { ancho: 0.26, alto: 0.46, fondo: 0.26 } },
];
const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
const buttonClass = "min-h-9 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-elevated)] disabled:opacity-45";

const SHELF_EVENTS = {
  PRODUCT_REMOVED: "SHELF_REMOVAL",
  PRODUCT_RETURNED: "SHELF_RETURN",
  PRODUCT_RESTOCKED: "SHELF_REPLENISH",
} as const;

export function TiendaPage(): ReactElement {
  const products = useGoodStockStore((s) => s.products);
  const inventory = useGoodStockStore((s) => s.inventoryBySku);
  const settings = useGoodStockStore((s) => s.settings);
  const alerts = useGoodStockStore((s) => s.alerts);
  const scenarioId = useGoodStockStore((s) => s.scenarioId);
  const connectionStatus = useGoodStockStore((s) => s.connectionStatus);
  const errorBanner = useGoodStockStore((s) => s.errorBanner);
  const saveSettings = useGoodStockStore((s) => s.saveSettings);
  const switchScenario = useGoodStockStore((s) => s.switchScenario);
  const pendingAction = useGoodStockStore((s) => s.pendingAction);
  const { cart, receipt, command, busy, notice, error, reserve, retry } = useStoreSimulator();

  const bays = useMemo(() => selectRepresentativeBays(products), [products]);
  const catalog = useMemo<EnvironmentProduct[]>(
    () => (bays.length > 0 ? bays.map((b) => b.environmentProduct) : FALLBACK_CATALOG),
    [bays],
  );

  const [activeZone, setActiveZone] = useState<InteractionZone | null>(null);
  const [lowConfidence, setLowConfidence] = useState(false);
  const [sceneError, setSceneError] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const environmentRef = useRef<EnvironmentHandle | null>(null);
  const playerRef = useRef<PlayerControllerHandle | null>(null);

  useEffect(
    () => onPlayerEvent((event) => {
      const state = useGoodStockStore.getState();
      if (state.scenarioId !== SIMULATOR_SCENARIO || state.connectionStatus !== "live" || state.pendingAction !== null) {
        return;
      }
      const simulator = useStoreSimulator.getState();
      if (event.type === "CHECKOUT_REQUESTED") {
        void simulator.pay(event.id);
        return;
      }
      const product = event.sku === null ? undefined : state.productsBySku[event.sku];
      const cameraId = state.anchors?.bays.find((bay) => bay.bay_id === product?.bay_id)?.camera_id;
      if (product === undefined || cameraId === undefined) {
        return;
      }
      const threshold = state.settings?.low_confidence_threshold ?? 0;
      void simulator.moveProduct(product, {
        event_id: `sim-vision-${event.id}`,
        scenario_id: SIMULATOR_SCENARIO,
        sku_id: product.sku_id,
        event_type: SHELF_EVENTS[event.type],
        quantity: event.quantity,
        camera_id: cameraId,
        confidence: lowConfidence && event.type === "PRODUCT_REMOVED" && threshold > 0 ? threshold / 2 : 1,
      });
    }),
    [lowConfidence],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    const quantities: Record<string, number> = {};
    const currentInventory = useGoodStockStore.getState().inventoryBySku;
    for (const p of catalog) {
      const bay = bays.find((b) => b.product.sku_id === p.sku);
      quantities[p.sku] = bay
        ? scaleShelfUnits(currentInventory[p.sku]?.observed_shelf_stock ?? bay.product.initial_stock, bay.product.shelf_capacity)
        : 10;
    }

    let env: EnvironmentHandle | null = null;
    setActiveZone(null);
    try {
      env = createEnvironment({ catalog, quantities, storeName: "Cuadra" });
      env.mount(container);
      setSceneError(false);
    } catch {
      env?.dispose();
      setSceneError(true);
      return;
    }

    const player = createPlayerController(env, {
      onZoneChange: setActiveZone,
      onPickup: (sku) => { emitPlayerEvent("PRODUCT_REMOVED", sku); },
      onReturn: (sku) => { emitPlayerEvent("PRODUCT_RETURNED", sku); },
      onRestock: (sku) => { emitPlayerEvent("PRODUCT_RESTOCKED", sku); },
      onCheckout: () => { emitPlayerEvent("CHECKOUT_REQUESTED", null); },
    });
    environmentRef.current = env;
    playerRef.current = player;
    player.setCarrying(useStoreSimulator.getState().cart.length > 0);
    const environment = env;

    return () => {
      player.dispose();
      environment.dispose();
      environmentRef.current = null;
      playerRef.current = null;
    };
  }, [bays, catalog]);

  const unitsInHand = cart.reduce((sum, line) => sum + line.quantity, 0);
  useEffect(() => {
    playerRef.current?.setCarrying(unitsInHand > 0);
  }, [unitsInHand]);

  useEffect(() => {
    const scene = environmentRef.current;
    if (scene === null) return;
    for (const { product } of bays) {
      const sku = product.sku_id;
      const stock = inventory[sku];
      if (stock === undefined) continue;
      scene.setObservedCount(sku, scaleShelfUnits(stock.observed_shelf_stock, product.shelf_capacity));
      scene.setBayLabel(sku, `${stock.observed_shelf_stock} en góndola`);
      const needsReview = alerts.some((alert) => alert.sku_id === sku && alert.status === "PENDING_REVIEW");
      scene.setBayStatus(sku, needsReview ? "review" : stock.observed_shelf_stock === 0 ? "empty" : "ok");
    }
  }, [alerts, bays, inventory]);

  const activeSku = activeZone?.kind === "bay" ? activeZone.sku : null;
  const activeProduct = bays.find(({ product }) => product.sku_id === activeSku)?.product;
  const activeStock = activeSku === null ? undefined : inventory[activeSku];
  const connected = scenarioId === SIMULATOR_SCENARIO && connectionStatus === "live";
  const disabled = !connected || busy || command !== null || pendingAction !== null;
  const threshold = settings?.low_confidence_threshold ?? 0;
  const receiptTotal = receipt?.lines.reduce((sum, line) => sum + line.quantity * line.product.price_clp, 0) ?? 0;

  return (
    <main className="flex min-h-dvh w-full flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)] lg:h-dvh lg:flex-row lg:overflow-hidden">
      <section aria-label="Supermercado 3D" className="relative h-[56dvh] min-h-72 overflow-hidden lg:h-full lg:flex-1">
        <div ref={containerRef} className="h-full w-full" />

        <div className="absolute left-4 top-4 flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2">
          <Link to={APP_ROUTES.inventario} className="inline-flex min-h-7 items-center gap-1 text-xs">
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" /> Panel de inventario
          </Link>
        </div>

        <div className="absolute inset-x-4 bottom-4 flex justify-center">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-2 text-xs">
            {sceneError ? "La vista 3D requiere WebGL." : activeZone === null && "Camina con WASD o las flechas hasta una góndola o la caja."}
            {activeZone?.kind === "bay" && `${activeProduct?.name ?? catalog.find((item) => item.sku === activeSku)?.nombreCorto ?? "Góndola"} · [E] Retirar · [R] Devolver · [F] Reponer`}
            {activeZone?.kind === "checkout" && `Caja · ${unitsInHand} en mano · [E] Pagar`}
          </div>
        </div>
      </section>

      <aside aria-label="Controles y caja" className="flex w-full flex-col gap-5 overflow-y-auto border-t border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 lg:w-88 lg:border-l lg:border-t-0">
        <header>
          <h1 className="font-display text-xl font-semibold">Cuadra · Simulador de tienda</h1>
          <p className="text-xs text-[var(--ink-muted)]">
            Cámara y caja simuladas · {connected ? "Conectado al panel" : "Sin conexión al escenario simulado"}
          </p>
        </header>
        {scenarioId !== SIMULATOR_SCENARIO && (
          <button type="button" className={buttonClass} onClick={() => void switchScenario(SIMULATOR_SCENARIO)}>
            Abrir escenario simulado
          </button>
        )}
        {errorBanner !== null && <p role="alert" className="text-xs text-[var(--signal-amber)]">{errorBanner}</p>}
        {settings?.shopper_sim_enabled && scenarioId === SIMULATOR_SCENARIO && (
          <button type="button" className={buttonClass} disabled={disabled} onClick={() => void saveSettings({
            scenario_id: SIMULATOR_SCENARIO,
            reconciliation_window_seconds: settings.reconciliation_window_seconds,
            low_confidence_threshold: settings.low_confidence_threshold,
            shopper_sim_enabled: false,
          })}>
            Pausar compras automáticas
          </button>
        )}
        <label className="flex min-h-9 items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={lowConfidence && threshold > 0}
            disabled={disabled || threshold <= 0}
            onChange={(event) => setLowConfidence(event.currentTarget.checked)}
          />
          Simular detección de baja confianza
        </label>
        {activeProduct !== undefined && activeStock !== undefined && (
          <section className="space-y-2 rounded-lg border border-[var(--border-subtle)] p-3">
            <h2 className="text-sm font-semibold">{activeProduct.name}</h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Góndola {activeStock.observed_shelf_stock} · Contable {activeStock.accounting_stock}
              {" · "}Pendientes {activeStock.pending_removals} · Reservas {activeStock.active_reservations}
            </p>
            <button type="button" className={buttonClass} disabled={disabled} onClick={() => void reserve(activeProduct)}>
              Reservar en línea
            </button>
          </section>
        )}
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingCart aria-hidden="true" className="h-4 w-4" /> En mano ({unitsInHand})
          </h2>
          {cart.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">Nada en mano.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-xs">
              {cart.map(({ product, quantity }) => (
                <li key={product.sku_id}>{quantity} × {product.name}</li>
              ))}
            </ul>
          )}
        </section>
        <div className="text-xs">
          {busy && <p className="text-[var(--ink-secondary)]">Registrando operación…</p>}
          <p role="status" className="text-[var(--brand-green-text)]">{notice}</p>
          <p role="alert" className="text-[var(--signal-amber)]">{error}</p>
          {command !== null && !busy && (
            <button type="button" className={`${buttonClass} mt-2`} disabled={!connected} onClick={() => void retry()}>
              Reintentar operación
            </button>
          )}
        </div>
        {receipt !== null && (
          <section className="space-y-3 rounded-lg border border-[var(--border-subtle)] p-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <ReceiptText aria-hidden="true" className="size-4" /> Boleta simulada
            </h2>
            <p className="break-all font-mono text-xs text-[var(--ink-muted)]">{receipt.id}</p>
            <ul className="space-y-2 text-xs">
              {receipt.lines.map(({ product, quantity }) => (
                <li key={product.sku_id} className="flex justify-between gap-2">
                  <span>{quantity} × {product.name}</span>
                  <span>{clp.format(quantity * product.price_clp)}</span>
                </li>
              ))}
            </ul>
            <p className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-sm font-semibold">
              <span>Total confirmado</span><span>{clp.format(receiptTotal)}</span>
            </p>
          </section>
        )}
      </aside>
    </main>
  );
}
