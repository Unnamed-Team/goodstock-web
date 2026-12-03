import type { ReactElement } from "react";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { Link } from "react-router";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import { useCartStore } from "../stores/cart_store";

export function TiendaPage(): ReactElement {
  const products = useGoodStockStore((state) => state.products);
  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);
  const totalItems = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + item.quantity, 0),
  );

  return (
    <main
      style={{ minBlockSize: "100dvh", inlineSize: "100%" }}
      className="flex flex-col items-center justify-center bg-[var(--surface-canvas)] p-6 text-[var(--ink-primary)]"
    >
      <section className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--brand-green-text)]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
              GoodStock · Tienda
            </h1>
            <p className="font-mono text-xs text-[var(--ink-muted)]">
              Escenario {scenarioId} · {connectionStatus}
            </p>
          </div>
        </div>

        <p className="text-sm text-[var(--ink-secondary)]">
          Punto de integración listo para el catálogo de compra en vivo. Productos en memoria:{" "}
          <strong className="tabular-metric text-[var(--ink-primary)]">{products.length}</strong> ·
          Carrito:{" "}
          <strong className="tabular-metric text-[var(--ink-primary)]">{totalItems}</strong>.
        </p>

        <Link
          to={APP_ROUTES.reposiciones}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--brand-green-border)] bg-[var(--brand-green)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-green-ink)] transition-opacity hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al Panel
        </Link>
      </section>
    </main>
  );
}
