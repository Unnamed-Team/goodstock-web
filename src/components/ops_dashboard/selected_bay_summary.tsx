import type { ReactElement } from "react";
import { Package } from "lucide-react";
import type { BaySkuEntry } from "../../hooks/use_active_bay";
import type { BayAnchor, RestockTask } from "../../services/api_client";

type SelectedBaySummaryProps = {
  bay: BayAnchor;
  skus: BaySkuEntry[];
  tasks: RestockTask[];
  pendingAction: string | null;
  onDispatch: (skuId: string) => void;
  onCancelDispatch: (skuId: string) => void;
};

export function SelectedBaySummary({
  bay,
  skus,
  tasks,
  pendingAction,
  onDispatch,
  onCancelDispatch,
}: SelectedBaySummaryProps): ReactElement {
  const taskBySku = new Map<string, RestockTask>();
  for (const task of tasks) {
    taskBySku.set(task.sku_id, task);
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Package className="size-4 shrink-0 text-[var(--ink-secondary)]" />
          <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
            {bay.aisle}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {skus.map((entry) => {
          const observed = entry.inventory?.observed_shelf_stock ?? 0;
          const capacity = entry.product?.shelf_capacity ?? 0;
          const backroom = entry.inventory?.backroom_stock ?? 0;
          const lowShelf = observed <= 2;
          const isFull = capacity > 0 && observed >= capacity;
          const task = taskBySku.get(entry.skuId);
          const status = task?.assignment_status ?? "IDLE";
          const isLoading =
            pendingAction === `dispatch:${entry.skuId}` ||
            pendingAction === `cancel_dispatch:${entry.skuId}`;

          return (
            <div
              key={entry.skuId}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-2.5 py-2 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-[var(--ink-primary)]">
                  {entry.product?.name ?? entry.skuId}
                </p>
                <p
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    lowShelf ? "text-[var(--signal-critical)]" : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {observed} / {capacity} · Bodega {backroom}
                </p>
              </div>

              {status === "DISPATCHED" ? (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => onCancelDispatch(entry.skuId)}
                  className="min-h-8 shrink-0 cursor-pointer rounded-md border border-[var(--signal-critical)]/40 px-2 text-[11px] font-semibold text-[var(--signal-critical)] hover:bg-[var(--signal-critical)]/10 disabled:opacity-50"
                >
                  {isLoading ? "Cancelando…" : "Cancelar"}
                </button>
              ) : status === "RESTOCKING" ? (
                <span className="shrink-0 rounded-md bg-[var(--brand-green)]/15 px-2 py-1 text-[11px] font-semibold text-[var(--brand-green-text)]">
                  Reponiendo
                </span>
              ) : isFull ? (
                <span className="shrink-0 text-[11px] font-medium text-[var(--ink-muted)]">
                  Llena
                </span>
              ) : backroom <= 0 ? (
                <span className="shrink-0 text-[11px] font-medium text-[var(--signal-amber)]">
                  Sin bodega
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => onDispatch(entry.skuId)}
                  className="min-h-8 shrink-0 cursor-pointer rounded-md border border-[var(--brand-green-border)] bg-[var(--brand-green)] px-2.5 text-[11px] font-semibold text-[var(--brand-green-ink)] hover:brightness-95 disabled:opacity-50"
                >
                  {isLoading ? "Enviando…" : "Enviar"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
