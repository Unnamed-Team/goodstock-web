import type { ReactElement } from "react";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router";
import { OperacionesPage } from "./pages/operaciones";
import { useGoodStockStore } from "./lib/ws_store";

function TiendaPlaceholderPage(): ReactElement {
  const products = useGoodStockStore((state) => state.products);
  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);

  return (
    <main
      style={{ minBlockSize: "100dvh", inlineSize: "100%" }}
      className="flex flex-col items-center justify-center bg-[var(--surface-canvas)] p-6 text-[var(--ink-primary)]"
    >
      <section className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
              GoodStock · Tienda Móvil
            </h1>
            <p className="font-mono text-xs text-[var(--ink-muted)]">
              Escenario {scenarioId} · {connectionStatus}
            </p>
          </div>
        </div>

        <p className="text-sm text-[var(--ink-secondary)]">
          Punto de integración listo para el catálogo móvil de compra en vivo.
          Productos cargados en memoria:{" "}
          <strong className="tabular-metric text-[var(--ink-primary)]">
            {products.length}
          </strong>
          .
        </p>

        <Link
          to="/operaciones"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-cobalt)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-cobalt-ink)] transition-opacity hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a Operaciones
        </Link>
      </section>
    </main>
  );
}

export function App(): ReactElement {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/operaciones" replace />} />
        <Route path="/operaciones" element={<OperacionesPage />} />
        <Route path="/tienda" element={<TiendaPlaceholderPage />} />
        <Route path="*" element={<Navigate to="/operaciones" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
