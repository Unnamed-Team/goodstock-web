import type { MouseEvent, ReactElement } from "react";
import { MapPin } from "lucide-react";
import type { RestockTask, UrgencyLevel } from "../../gen/contracts";
import { RestockActionButton } from "../ui/restock_action_button";

type PriorityQueueItemProps = {
  task: RestockTask;
  isSelected: boolean;
  isRestocking: boolean;
  onSelect: (taskId: string) => void;
  onRestock: (skuId: string) => void;
};

function urgencyTextClass(urgency: UrgencyLevel): string {
  switch (urgency) {
    case "CRITICAL":
      return "text-[var(--signal-critical)]";
    case "HIGH":
      return "text-[var(--signal-amber)]";
    case "MEDIUM":
      return "text-[var(--ink-secondary)]";
    case "LOW":
      return "text-[var(--brand-green-text)]";
  }
}

function formatRemainingLabel(observedStock: number): string {
  if (observedStock === 0) {
    return "Sin stock en góndola";
  }
  if (observedStock === 1) {
    return "Queda 1 en góndola";
  }
  return `Quedan ${observedStock} en góndola`;
}

export function PriorityQueueItem({
  task,
  isSelected,
  isRestocking,
  onSelect,
  onRestock,
}: PriorityQueueItemProps): ReactElement {
  const handleCompleteClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    onRestock(task.sku_id);
  };

  return (
    <li
      onMouseEnter={() => onSelect(task.task_id)}
      onClick={() => onSelect(task.task_id)}
      className={`group flex cursor-pointer items-center justify-between gap-4 rounded-xl border p-3.5 transition-colors ${
        isSelected
          ? "border-[var(--accent-primary)] bg-[var(--surface-elevated)]"
          : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] hover:border-[var(--border-strong)]"
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-base font-semibold leading-snug text-[var(--ink-primary)] sm:text-lg">
          {task.product_name}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-sm font-medium text-[var(--ink-primary)]">
            <MapPin className="size-4 shrink-0 text-[var(--ink-secondary)]" />
            {task.aisle}
          </span>
          <span className={`text-sm font-semibold ${urgencyTextClass(task.urgency)}`}>
            {formatRemainingLabel(task.observed_shelf_stock)}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3.5">
        <div className="flex flex-col items-end justify-center text-right">
          <span className="font-mono text-lg font-bold leading-none text-[var(--ink-primary)] tabular-nums">
            +{task.units_to_restock}
          </span>
          <span className="mt-1 text-[11px] font-medium text-[var(--ink-secondary)]">
            a reponer
          </span>
        </div>

        <RestockActionButton
          size="tile"
          disabled={isRestocking}
          isLoading={isRestocking}
          onClick={handleCompleteClick}
        />
      </div>
    </li>
  );
}
