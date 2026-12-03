import type { MouseEvent, ReactElement } from "react";
import { MapPin } from "lucide-react";
import type { RestockTask } from "../../services/api_client";
import { RestockActionButton } from "../ui/restock_action_button";

type PriorityQueueItemProps = {
  task: RestockTask;
  isSelected: boolean;
  isLoading: boolean;
  onSelect: (taskId: string) => void;
  onDispatch: (skuId: string) => void;
  onCancelDispatch: (skuId: string) => void;
};

export function PriorityQueueItem({
  task,
  isSelected,
  isLoading,
  onSelect,
  onDispatch,
  onCancelDispatch,
}: PriorityQueueItemProps): ReactElement {
  const handleDispatchClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    onDispatch(task.sku_id);
  };

  const handleCancelClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    onCancelDispatch(task.sku_id);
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
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-base font-semibold leading-snug text-[var(--ink-primary)] sm:text-lg">
          {task.product_name}
        </p>

        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-sm font-medium text-[var(--ink-primary)]">
            <MapPin className="size-4 shrink-0 text-[var(--ink-secondary)]" />
            {task.aisle}
          </span>
        </div>
      </div>

      <RestockActionButton
        size="tile"
        observedStock={task.observed_shelf_stock}
        shelfCapacity={task.shelf_capacity}
        backroomStock={task.backroom_stock}
        pendingRemovals={task.pending_removals}
        storeTotalStock={task.store_total_stock}
        assignmentStatus={task.assignment_status}
        urgency={task.urgency}
        disabled={isLoading}
        isLoading={isLoading}
        onDispatch={handleDispatchClick}
        onCancel={handleCancelClick}
      />
    </li>
  );
}
