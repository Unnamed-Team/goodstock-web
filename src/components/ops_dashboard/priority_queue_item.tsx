import type { ReactElement } from "react";
import { MapPin } from "lucide-react";
import type { RestockTask, UrgencyLevel } from "../../services/api_client";
import { RestockActionButton } from "../ui/restock_action_button";

type PriorityQueueItemProps = {
  task: RestockTask;
  isSelected: boolean;
  isLoading: boolean;
  onSelect: (taskId: string) => void;
  onDispatch: (skuId: string) => void;
  onCancelDispatch: (skuId: string) => void;
};

const urgencyLabels: Record<UrgencyLevel, string> = {
  CRITICAL: "Urgencia crítica",
  HIGH: "Urgencia alta",
  MEDIUM: "Urgencia media",
  LOW: "Urgencia baja",
};

export function PriorityQueueItem({
  task,
  isSelected,
  isLoading,
  onSelect,
  onDispatch,
  onCancelDispatch,
}: PriorityQueueItemProps): ReactElement {
  return (
    <li
      className={`flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
        isSelected
          ? "border-[var(--accent-primary)] bg-[var(--surface-elevated)]"
          : "border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
      }`}
    >
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-base font-semibold leading-snug">{task.product_name}</h3>
        <p className={`text-sm ${
          task.urgency === "CRITICAL" ? "text-[var(--signal-critical)]"
            : task.urgency === "HIGH" ? "text-[var(--signal-amber)]"
              : "text-[var(--ink-secondary)]"
        }`}>
          {urgencyLabels[task.urgency]}
          {task.units_to_restock > 0 ? ` · Reponer ${task.units_to_restock} un.` : ""}
        </p>
        <button
          type="button"
          aria-label={`Ver ${task.product_name} en el mapa`}
          aria-pressed={isSelected}
          onClick={() => onSelect(task.task_id)}
          className="inline-flex min-h-11 items-center gap-1.5 text-left text-sm font-medium text-[var(--ink-secondary)] hover:underline"
        >
          <MapPin aria-hidden="true" className="size-4 shrink-0" /> {task.aisle}
        </button>
      </div>

      <RestockActionButton
        observedStock={task.observed_shelf_stock}
        shelfCapacity={task.shelf_capacity}
        backroomStock={task.backroom_stock}
        pendingRemovals={task.pending_removals}
        activeCartQty={task.active_cart_qty}
        misplacedQty={task.misplaced_qty}
        storeTotalStock={task.store_total_stock}
        assignmentStatus={task.assignment_status}
        urgency={task.urgency}
        isLoading={isLoading}
        onDispatch={() => {
          onSelect(task.task_id);
          onDispatch(task.sku_id);
        }}
        onCancel={() => onCancelDispatch(task.sku_id)}
      />
    </li>
  );
}
