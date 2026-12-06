"use client";

import { useMemo, useState, type ReactElement } from "react";
import { Search } from "lucide-react";
import { RestockAction, ShelfMeter } from "../components/ui/restock_action_button";
import { formatAisle } from "../lib/format_aisle";
import { useGoodStockStore } from "../lib/ws_store";

type StockFilter = "all" | "low" | "full";

export function InventarioPage(): ReactElement {
  const products = useGoodStockStore((state) => state.products);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);
  const tasks = useGoodStockStore((state) => state.tasks);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const dispatchRestock = useGoodStockStore((state) => state.dispatchRestock);
  const cancelDispatch = useGoodStockStore((state) => state.cancelDispatch);

  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);

  const [query, setQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");

  const tasksBySku = useMemo(() => {
    const map: Record<string, (typeof tasks)[number]> = {};
    for (const task of tasks) {
      map[task.sku_id] = task;
    }
    return map;
  }, [tasks]);

  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return products
      .map((product) => {
        const inv = inventoryBySku[product.sku_id] ?? null;
        const task = tasksBySku[product.sku_id] ?? null;
        const observed = inv?.observed_shelf_stock ?? 0;
        const backroom = inv?.backroom_stock ?? 0;
        const pending = inv?.pending_removals ?? 0;
        const totalStore = observed + pending + backroom;
        return { product, inv, task, observed, backroom, pending, totalStore };
      })
      .filter((row) => {
        if (normalized.length > 0) {
          const hit =
            row.product.name.toLowerCase().includes(normalized) ||
            row.product.sku_id.toLowerCase().includes(normalized) ||
            row.product.aisle.toLowerCase().includes(normalized);
          if (!hit) {
            return false;
          }
        }
        if (stockFilter === "low") {
          return row.observed < row.product.shelf_capacity * 0.45;
        }
        if (stockFilter === "full") {
          return row.observed >= row.product.shelf_capacity;
        }
        return true;
      });
  }, [inventoryBySku, products, query, stockFilter, tasksBySku]);

  const items = rows.map(({ product, inv, task, observed, backroom, pending, totalStore }) => {
    const assignmentStatus = task?.assignment_status ?? "IDLE";
    const isLoading =
      pendingAction === `dispatch:${product.sku_id}` ||
      pendingAction === `cancel:${product.sku_id}`;
    return {
      product,
      backroom,
      pending,
      totalStore,
      accounting: inv?.erp_stock ?? 0,
      online: inv?.available_online ?? 0,
      meter: (
        <ShelfMeter
          observedStock={observed}
          shelfCapacity={product.shelf_capacity}
          backroomStock={backroom}
          pendingRemovals={pending}
          activeCartQty={inv?.active_cart_qty ?? 0}
          misplacedQty={inv?.misplaced_qty ?? 0}
          storeTotalStock={totalStore}
          assignmentStatus={assignmentStatus}
          urgency={task?.urgency ?? "LOW"}
        />
      ),
      action: (
        <RestockAction
          observedStock={observed}
          shelfCapacity={product.shelf_capacity}
          backroomStock={backroom}
          assignmentStatus={assignmentStatus}
          isLoading={isLoading}
          onDispatch={() => void dispatchRestock(product.sku_id)}
          onCancel={() => void cancelDispatch(product.sku_id)}
        />
      ),
    };
  });

  const clearFilters = (): void => {
    setQuery("");
    setStockFilter("all");
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-extrabold">Inventario</h1>
        <p className="text-[var(--ink-secondary)]">
          Cuánto hay de cada producto en sala, en bodega y en el sistema.
        </p>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <label className="relative flex items-center md:w-80">
          <span className="sr-only">Buscar producto o pasillo</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 size-5 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar producto o pasillo"
            className="min-h-12 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-panel)] pr-3 pl-10 text-base placeholder:text-[var(--ink-muted)]"
          />
        </label>

        <div role="group" aria-label="Filtrar por stock" className="segmented">
          {(
            [
              { id: "all", label: "Todos" },
              { id: "low", label: "Stock bajo" },
              { id: "full", label: "Llenos" },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={stockFilter === option.id}
              onClick={() => setStockFilter(option.id)}
              className="segment"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-[var(--border-strong)] px-4 py-12 text-center">
          {products.length === 0 ? (
            <>
              <p className="font-display text-lg font-extrabold">
                {connectionStatus === "live" ? "Todavía no hay productos" : "Esperando el inventario"}
              </p>
              <p className="max-w-sm text-[var(--ink-secondary)]">
                {connectionStatus === "live"
                  ? "Cuando la tienda cargue su catálogo, aparecerá aquí."
                  : "Si no aparece en unos segundos, revisa la red y vuelve a cargar la página."}
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-lg font-extrabold">Ningún producto coincide</p>
              <button type="button" onClick={clearFilters} className="btn btn-secondary">
                Quitar filtros
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <ul className="grid gap-2.5 md:grid-cols-2 xl:hidden">
            {items.map((item) => (
              <li
                key={item.product.sku_id}
                className="flex flex-col gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3"
              >
                <h2 className="text-lg font-bold leading-tight">{item.product.name}</h2>
                <p className="text-sm font-bold">{formatAisle(item.product.aisle)}</p>
                {item.meter}
                <dl className="grid grid-cols-3 gap-2 text-sm">
                  {[
                    ["En bodega", item.backroom],
                    ["En carros", item.pending],
                    ["Total tienda", item.totalStore],
                    ["En sistema", item.accounting],
                    ["Venta online", item.online],
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-col">
                      <dt className="text-[var(--ink-muted)]">{label}</dt>
                      <dd className="text-base font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex justify-end pt-1">{item.action}</div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] xl:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[var(--border-strong)] text-[var(--ink-secondary)]">
                  <th scope="col" className="px-4 py-3">Producto</th>
                  <th scope="col" className="w-44 px-3 py-3">En sala</th>
                  <th scope="col" className="px-3 py-3 text-right">Bodega</th>
                  <th scope="col" className="px-3 py-3 text-right">En carros</th>
                  <th scope="col" className="px-3 py-3 text-right">Sistema</th>
                  <th scope="col" className="px-3 py-3 text-right">Online</th>
                  <th scope="col" className="px-3 py-3 text-right">Total</th>
                  <th scope="col" className="px-4 py-3">Reposición</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {items.map((item) => (
                  <tr key={item.product.sku_id} className="hover:bg-[var(--surface-elevated)]">
                    <th scope="row" className="px-4 py-2 font-normal">
                      <span className="block font-bold">{item.product.name}</span>
                      <span className="block text-[var(--ink-muted)]">
                        {formatAisle(item.product.aisle)}
                      </span>
                    </th>
                    <td className="px-3 py-2">{item.meter}</td>
                    <td className="px-3 py-2 text-right">{item.backroom}</td>
                    <td className="px-3 py-2 text-right">{item.pending}</td>
                    <td className="px-3 py-2 text-right">{item.accounting}</td>
                    <td className="px-3 py-2 text-right">{item.online}</td>
                    <td className="px-3 py-2 text-right font-bold">{item.totalStore}</td>
                    <td className="px-4 py-2">{item.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
