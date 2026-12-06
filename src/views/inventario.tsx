"use client";

import { useMemo, useState, type ReactElement } from "react";
import { Search } from "lucide-react";
import { RestockActionButton } from "../components/ui/restock_action_button";
import { useGoodStockStore } from "../lib/ws_store";

type StockFilter = "all" | "low" | "full";

export function InventarioPage(): ReactElement {
  const products = useGoodStockStore((state) => state.products);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);
  const tasks = useGoodStockStore((state) => state.tasks);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const dispatchRestock = useGoodStockStore((state) => state.dispatchRestock);
  const cancelDispatch = useGoodStockStore((state) => state.cancelDispatch);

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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Inventario en tienda
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            Control en vivo entre góndola, bodega, carros en sala y registro contable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 size-4 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar producto, marca o pasillo..."
              className="h-9 w-64 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] pr-3 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </label>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-0.5 text-xs">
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
                onClick={() => setStockFilter(option.id)}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
                  stockFilter === option.id
                    ? "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="px-4 py-3 font-semibold">Producto</th>
              <th className="px-3 py-3 font-semibold">Pasillo</th>
              <th className="px-3 py-3 text-right font-semibold">Góndola</th>
              <th className="px-3 py-3 text-right font-semibold">Trastienda</th>
              <th className="px-3 py-3 text-right font-semibold">En carros</th>
              <th className="px-3 py-3 text-right font-semibold">Contable</th>
              <th className="px-3 py-3 text-right font-semibold">Online</th>
              <th className="px-3 py-3 text-right font-semibold">Total tienda</th>
              <th className="px-4 py-3 font-semibold">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {rows.map(({ product, inv, task, observed, backroom, pending, totalStore }) => {
              const isLoading =
                pendingAction === `dispatch:${product.sku_id}` ||
                pendingAction === `cancel:${product.sku_id}`;
              return (
                <tr
                  key={product.sku_id}
                  className="transition-colors hover:bg-[var(--surface-elevated)]/60"
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[var(--ink-primary)]">{product.name}</div>
                    <div className="tabular-nums text-[11px] text-[var(--ink-muted)]">
                      {product.brand} · ${product.price_clp.toLocaleString("es-CL")}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[var(--ink-secondary)]">{product.aisle}</td>
                  <td className="px-3 py-3 text-right tabular-nums font-semibold tabular-nums text-[var(--ink-primary)]">
                    {observed} / {product.shelf_capacity}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums tabular-nums text-[var(--ink-primary)]">
                    {backroom}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums tabular-nums text-[var(--ink-secondary)]">
                    {pending}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums tabular-nums text-[var(--ink-secondary)]">
                    {inv?.erp_stock ?? 0}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums tabular-nums text-[var(--ink-secondary)]">
                    {inv?.available_online ?? 0}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums font-bold tabular-nums text-[var(--ink-primary)]">
                    {totalStore}
                  </td>
                  <td className="px-4 py-2.5">
                    <RestockActionButton
                      size="compact"
                      observedStock={observed}
                      shelfCapacity={product.shelf_capacity}
                      backroomStock={backroom}
                      pendingRemovals={pending}
                      activeCartQty={inv?.active_cart_qty ?? 0}
                      misplacedQty={inv?.misplaced_qty ?? 0}
                      storeTotalStock={totalStore}
                      assignmentStatus={task?.assignment_status ?? "IDLE"}
                      urgency={task?.urgency ?? "LOW"}
                      isLoading={isLoading}
                      onDispatch={() => void dispatchRestock(product.sku_id)}
                      onCancel={() => void cancelDispatch(product.sku_id)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
