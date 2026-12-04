import type { ReactElement } from "react";
import { Package } from "lucide-react";
import type { BayAnchor } from "../../services/api_client";
import type { BaySkuEntry } from "../../hooks/use_active_bay";

type SelectedBaySummaryProps = {
  bay: BayAnchor;
  skus: BaySkuEntry[];
};

export function SelectedBaySummary({
  bay,
  skus,
}: SelectedBaySummaryProps): ReactElement {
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
          const lowShelf = observed <= 2;

          return (
            <div
              key={entry.skuId}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-2.5 py-1.5 text-xs"
            >
              <span className="truncate font-medium text-[var(--ink-primary)]">
                {entry.product?.name ?? entry.skuId}
              </span>
              <span
                className={`shrink-0 font-semibold ${
                  lowShelf ? "text-[var(--signal-critical)]" : "text-[var(--ink-secondary)]"
                }`}
              >
                {observed} / {capacity}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
