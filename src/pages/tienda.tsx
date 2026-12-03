import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { Link } from "react-router";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import { createEnvironment } from "../scene3d";
import type { EnvironmentHandle, EnvironmentProduct, InteractionZone } from "../scene3d";
import { createPlayerController } from "../scene3d/player/createPlayerController";
import type { PlayerControllerHandle } from "../scene3d/player/createPlayerController";
import { emitPlayerEvent, onPlayerEvent } from "../scene3d/player/playerEvents";
import type { PlayerEvent } from "../scene3d/player/playerEvents";
import { scaleShelfUnits, selectRepresentativeBays } from "../services/spatial_projection";
import { useCartStore } from "../stores/cart_store";

// Solo se usa si el backend está apagado, para poder probar el personaje.
const FALLBACK_CATALOG: EnvironmentProduct[] = [
  { sku: "SKU-001", nombreCorto: "Leche", color: "#3B82F6", acento: "#DBEAFE", forma: "caja-alta", tamano: { ancho: 0.24, alto: 0.42, fondo: 0.24 } },
  { sku: "SKU-002", nombreCorto: "Cereal", color: "#F59E0B", acento: "#FEF3C7", forma: "caja-ancha", tamano: { ancho: 0.34, alto: 0.44, fondo: 0.18 } },
  { sku: "SKU-003", nombreCorto: "Café", color: "#78350F", acento: "#FDE68A", forma: "cilindro", tamano: { ancho: 0.24, alto: 0.36, fondo: 0.24 } },
  { sku: "SKU-004", nombreCorto: "Jugo", color: "#EA580C", acento: "#FFEDD5", forma: "cilindro", tamano: { ancho: 0.26, alto: 0.46, fondo: 0.26 } },
];

export function TiendaPage(): ReactElement {
  const products = useGoodStockStore((s) => s.products);
  const scenarioId = useGoodStockStore((s) => s.scenarioId);
  const connectionStatus = useGoodStockStore((s) => s.connectionStatus);
  const items = useCartStore((s) => s.items);

  const bays = useMemo(() => selectRepresentativeBays(products), [products]);
  const catalog = useMemo<EnvironmentProduct[]>(
    () => (bays.length > 0 ? bays.map((b) => b.environmentProduct) : FALLBACK_CATALOG),
    [bays],
  );
  const catalogSignature = catalog.map((p) => p.sku).join("|");

  const [activeZone, setActiveZone] = useState<InteractionZone | null>(null);
  const [eventLog, setEventLog] = useState<PlayerEvent[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<PlayerControllerHandle | null>(null);

  const handlersRef = useRef({
    pickup: (sku: string): void => {
      useCartStore.getState().addItem(sku, 1);
      emitPlayerEvent("PRODUCT_REMOVED", sku);
    },
    return: (sku: string): void => {
      const cart = useCartStore.getState();
      const qty = cart.items.find((i) => i.sku_id === sku)?.quantity ?? 0;
      if (qty <= 0) return;
      cart.updateQuantity(sku, qty - 1);
      emitPlayerEvent("PRODUCT_RETURNED", sku);
    },
    restock: (sku: string): void => {
      emitPlayerEvent("PRODUCT_RESTOCKED", sku);
    },
    checkout: (): void => {
      if (useCartStore.getState().items.length === 0) return;
      emitPlayerEvent("CHECKOUT_REQUESTED", null);
    },
  });

  useEffect(
    () => onPlayerEvent((ev) => setEventLog((prev) => [ev, ...prev].slice(0, 8))),
    [],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    const quantities: Record<string, number> = {};
    for (const p of catalog) {
      const bay = bays.find((b) => b.product.sku_id === p.sku);
      quantities[p.sku] = bay
        ? scaleShelfUnits(bay.product.initial_stock, bay.product.shelf_capacity)
        : 10;
    }

    let env: EnvironmentHandle;
    try {
      env = createEnvironment({ catalog, quantities, storeName: "Tienda" });
      env.mount(container);
    } catch {
      return;
    }

    const player = createPlayerController(env, {
      onZoneChange: setActiveZone,
      onPickup: (sku) => handlersRef.current.pickup(sku),
      onReturn: (sku) => handlersRef.current.return(sku),
      onRestock: (sku) => handlersRef.current.restock(sku),
      onCheckout: () => handlersRef.current.checkout(),
    });
    playerRef.current = player;
    player.setCarrying(useCartStore.getState().items.length > 0);

    return () => {
      player.dispose();
      env.dispose();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogSignature]);

  const unitsInHand = items.reduce((sum, i) => sum + i.quantity, 0);
  useEffect(() => {
    playerRef.current?.setCarrying(unitsInHand > 0);
  }, [unitsInHand]);

  const nameOf = (sku: string): string =>
    catalog.find((p) => p.sku === sku)?.nombreCorto ?? sku;

  return (
    <main className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)] lg:flex-row">
      <section className="relative flex-1 overflow-hidden">
        <div ref={containerRef} className="h-full w-full" />

        <div className="absolute left-4 top-4 flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2">
          <Link to={APP_ROUTES.reposiciones} className="inline-flex items-center gap-1 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Panel
          </Link>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            {scenarioId} · {connectionStatus}
          </span>
        </div>

        <div className="absolute inset-x-4 bottom-4 flex justify-center">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-4 py-2 text-xs">
            {activeZone === null && "Camina con WASD / Flechas hasta una góndola o la caja."}
            {activeZone?.kind === "bay" &&
              `${nameOf(activeZone.sku)} · [E] Retirar · [R] Devolver · [F] Reponer`}
            {activeZone?.kind === "checkout" && `Caja · ${unitsInHand} en mano · [E] Pagar`}
          </div>
        </div>
      </section>

      <aside className="flex w-full flex-col gap-4 overflow-y-auto border-t border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 lg:w-80 lg:border-l lg:border-t-0">
        <div>
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <ShoppingCart className="h-4 w-4" /> En mano ({unitsInHand})
          </h2>
          {items.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">Nada en mano.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-xs">
              {items.map((i) => (
                <li key={i.sku_id}>{i.quantity}× {nameOf(i.sku_id)}</li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold">Eventos del personaje</h2>
          <ul className="flex flex-col gap-1 font-mono text-[11px]">
            {eventLog.map((ev) => (
              <li key={ev.id}>
                [{ev.type}] {ev.sku ?? "carrito"}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </main>
  );
}
