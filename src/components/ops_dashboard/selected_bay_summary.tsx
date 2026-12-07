import type { ReactElement } from "react";
import { Package } from "lucide-react";
import type { AisleGroup, BaySkuEntry } from "../../hooks/use_active_bay";
import type { RestockTask } from "../../services/api_client";

type SelectedBaySummaryProps = {
  aisleGroup: AisleGroup;
  skus: BaySkuEntry[];
  tasks: RestockTask[];
  pendingAction: string | null;
  canDispatch?: boolean;
  onDispatch: (skuId: string) => void;
  onCancelDispatch: (skuId: string) => void;
};

export function SelectedBaySummary({
  aisleGroup,
  skus,
  tasks,
  pendingAction,
  canDispatch = true,
  onDispatch,
  onCancelDispatch,
}: SelectedBaySummaryProps): ReactElement {
  const taskBySku = new Map<string, RestockTask>();
  for (const task of tasks) {
    taskBySku.set(task.sku_id, task);
  }

  const headerLabel =
    aisleGroup.sections.length > 0
      ? `${aisleGroup.aisleTitle}, ${aisleGroup.sections.join(" y ")}`
      : aisleGroup.aisleTitle;

  return (
    <div className="flex flex-col gap-2 border-t-2 border-[var(--border-subtle)] pt-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Package className="size-4 shrink-0 text-[var(--ink-secondary)]" />
          <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
            {headerLabel}
          </p>
        </div>
      </div>

      <ul className="flex flex-col divide-y divide-[var(--border-subtle)]">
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
            pendingAction === `cancel:${entry.skuId}`;

          return (
            <li
              key={entry.skuId}
              className="flex items-center justify-between gap-3 py-2 text-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-snug text-[var(--ink-primary)]">
                  {entry.product?.name ?? entry.skuId}
                </p>
                <p
                  className={`tabular-nums ${
                    lowShelf
                      ? "font-bold text-[var(--signal-critical)]"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {observed}/{capacity} en sala, {backroom} en bodega
                  {entry.sectionLabel !== null ? ` · ${entry.sectionLabel}` : ""}
                </p>
              </div>

              {status === "DISPATCHED" ? (
                <button
                  type="button"
                  disabled={isLoading || !canDispatch}
                  onClick={() => onCancelDispatch(entry.skuId)}
                  className="btn btn-quiet shrink-0 px-2 text-sm"
                >
                  {isLoading ? "Cancelando…" : "Cancelar"}
                </button>
              ) : status === "RESTOCKING" ? (
                <span className="shrink-0 rounded-md bg-[var(--state-ok-soft)] px-2 py-1 text-sm font-bold text-[var(--state-ok)]">
                  Reponiendo
                </span>
              ) : isFull ? (
                <span className="shrink-0 text-sm text-[var(--ink-muted)]">
                  Llena
                </span>
              ) : backroom <= 0 ? (
                <span className="shrink-0 text-sm text-[var(--signal-amber)]">
                  Sin bodega
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isLoading || !canDispatch}
                  onClick={() => onDispatch(entry.skuId)}
                  className="btn btn-secondary shrink-0 px-3 text-sm"
                >
                  {isLoading ? "Enviando…" : "Enviar"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
