import type { ReactElement } from "react";
import { MapPin, ShieldAlert } from "lucide-react";
import { formatAisle } from "../../lib/format_aisle";
import type { RestockTask, UrgencyLevel } from "../../services/api_client";
import { RestockAction, ShelfMeter } from "../ui/restock_action_button";

type PriorityQueueItemProps = {
  task: RestockTask;
  isLead: boolean;
  isSelected: boolean;
  isLoading: boolean;
  canDispatch?: boolean;
  canReviewAlerts?: boolean;
  pendingAlertCount: number;
  onSelect: (taskId: string) => void;
  onDispatch: (skuId: string) => void;
  onCancelDispatch: (skuId: string) => void;
  onReviewAlert: (skuId: string) => void;
};

const quietTag = "bg-[var(--attention-soft)] text-[var(--attention-soft-ink)]";

const urgencyTagClass: Record<UrgencyLevel, string> = {
  CRITICAL: "bg-[var(--critical-solid)] text-[var(--critical-solid-ink)]",
  HIGH: "bg-[var(--attention)] text-[var(--attention-ink)]",
  MEDIUM: quietTag,
  LOW: quietTag,
};

export function PriorityQueueItem({
  task,
  isLead,
  isSelected,
  isLoading,
  canDispatch = true,
  canReviewAlerts = true,
  pendingAlertCount,
  onSelect,
  onDispatch,
  onCancelDispatch,
  onReviewAlert,
}: PriorityQueueItemProps): ReactElement {
  const tagClass =
    isLead && task.urgency !== "CRITICAL"
      ? "bg-[var(--attention)] text-[var(--attention-ink)]"
      : urgencyTagClass[task.urgency];

  return (
    <li
      className={`flex overflow-hidden rounded-lg border-2 bg-[var(--surface-panel)] ${
        isSelected ? "border-[var(--action-text)]" : "border-[var(--border-subtle)]"
      }`}
    >
      <div
        className={`flex shrink-0 flex-col items-center justify-center gap-1.5 px-2 py-3 text-center ${tagClass} ${
          isLead ? "w-28 sm:w-32" : "w-24 sm:w-28"
        }`}
      >
        <span className="text-xs font-bold leading-none opacity-90">En sala</span>
        <span className="font-figure inline-flex items-baseline leading-none">
          <span className={isLead ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"}>
            {task.observed_shelf_stock}
          </span>
          <span className={isLead ? "text-lg opacity-75 sm:text-xl" : "text-sm opacity-75 sm:text-base"}>
            /{task.shelf_capacity}
          </span>
        </span>
        {task.units_to_restock > 0 ? (
          <span className="text-xs font-semibold leading-tight opacity-90">
            Reponer {task.units_to_restock}
          </span>
        ) : (
          <span className="text-xs font-semibold leading-tight opacity-90">Completa</span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-3 py-3 sm:px-4">
        <h3 className={`font-bold leading-tight ${isLead ? "text-xl sm:text-2xl" : "text-lg"}`}>
          {task.product_name}
        </h3>
        <button
          type="button"
          aria-label={`Ver ${task.product_name} en el mapa, ${formatAisle(task.aisle)}`}
          aria-pressed={isSelected}
          onClick={() => onSelect(task.task_id)}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 self-start text-left text-sm font-bold text-[var(--ink-primary)] underline decoration-[var(--border-strong)] underline-offset-4"
        >
          <MapPin aria-hidden="true" className="size-4 shrink-0" />
          {formatAisle(task.aisle)}
        </button>

        <ShelfMeter
          observedStock={task.observed_shelf_stock}
          shelfCapacity={task.shelf_capacity}
          backroomStock={task.backroom_stock}
          pendingRemovals={task.pending_removals}
          activeCartQty={task.active_cart_qty}
          misplacedQty={task.misplaced_qty}
          storeTotalStock={task.store_total_stock}
          assignmentStatus={task.assignment_status}
          urgency={task.urgency}
          showCaption={false}
        />

        <div
          className={`flex gap-x-3 gap-y-2 pt-0.5 ${
            isLead ? "flex-col" : "flex-wrap items-center justify-between"
          }`}
        >
          {pendingAlertCount > 0 ? (
            <button
              type="button"
              disabled={!canReviewAlerts}
              onClick={() => onReviewAlert(task.sku_id)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 self-start text-sm font-bold text-[var(--signal-amber)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-current disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShieldAlert aria-hidden="true" className="size-4 shrink-0" />
              {pendingAlertCount === 1
                ? "Verificar diferencia"
                : `${pendingAlertCount} diferencias por verificar`}
            </button>
          ) : (
            <span aria-hidden="true" className={isLead ? "hidden" : "flex-1"} />
          )}
          <RestockAction
            observedStock={task.observed_shelf_stock}
            shelfCapacity={task.shelf_capacity}
            backroomStock={task.backroom_stock}
            assignmentStatus={task.assignment_status}
            isLoading={isLoading}
            canDispatch={canDispatch}
            emphasis={isLead ? "primary" : "secondary"}
            onDispatch={() => {
              onSelect(task.task_id);
              onDispatch(task.sku_id);
            }}
            onCancel={() => onCancelDispatch(task.sku_id)}
          />
        </div>
      </div>
    </li>
  );
}
