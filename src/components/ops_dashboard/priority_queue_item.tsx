import type { ReactElement } from "react";
import { AlertTriangle, ArrowUp, MapPin, PackagePlus } from "lucide-react";
import { formatAisle } from "../../lib/format_aisle";
import type { RestockTask, UrgencyLevel } from "../../services/api_client";
import { RestockAction, ShelfMeter } from "../ui/restock_action_button";

type PriorityQueueItemProps = {
  task: RestockTask;
  isLead: boolean;
  isSelected: boolean;
  isLoading: boolean;
  onSelect: (taskId: string) => void;
  onDispatch: (skuId: string) => void;
  onCancelDispatch: (skuId: string) => void;
};

type UrgencyStyle = {
  label: string;
  tag: string;
  icon: ReactElement | null;
};

const quietTag = "bg-[var(--attention-soft)] text-[var(--attention-soft-ink)]";

const urgencyStyles: Record<UrgencyLevel, UrgencyStyle> = {
  CRITICAL: {
    label: "Urgencia crítica",
    tag: "bg-[var(--critical-solid)] text-[var(--critical-solid-ink)]",
    icon: <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />,
  },
  HIGH: {
    label: "Urgencia alta",
    tag: "bg-[var(--attention)] text-[var(--attention-ink)]",
    icon: <ArrowUp aria-hidden="true" className="size-4 shrink-0" />,
  },
  MEDIUM: { label: "Urgencia media", tag: quietTag, icon: null },
  LOW: { label: "Urgencia baja", tag: quietTag, icon: null },
};

export function PriorityQueueItem({
  task,
  isLead,
  isSelected,
  isLoading,
  onSelect,
  onDispatch,
  onCancelDispatch,
}: PriorityQueueItemProps): ReactElement {
  const urgency = urgencyStyles[task.urgency];
  const tagClass = isLead && task.urgency !== "CRITICAL"
    ? "bg-[var(--attention)] text-[var(--attention-ink)]"
    : urgency.tag;

  return (
    <li
      className={`flex overflow-hidden rounded-lg border-2 bg-[var(--surface-panel)] ${
        isSelected ? "border-[var(--action-text)]" : "border-[var(--border-subtle)]"
      }`}
    >
      <div
        className={`flex shrink-0 flex-col items-center justify-start gap-1 px-1 pt-4 text-center ${tagClass} ${
          isLead ? "w-28 sm:w-36" : "w-[4.75rem] sm:w-24"
        }`}
      >
        {task.units_to_restock > 0 ? (
          <>
            <span className="text-sm font-bold leading-none">Reponer</span>
            <span className={`font-figure leading-none ${isLead ? "text-7xl sm:text-8xl" : "text-5xl"}`}>
              {task.units_to_restock}
            </span>
            <span className="text-sm leading-none">
              {task.units_to_restock === 1 ? "unidad" : "unidades"}
            </span>
          </>
        ) : (
          <PackagePlus aria-hidden="true" className="size-8" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 px-3 py-3 sm:px-4">
        {isLead ? (
          <p className="font-display text-sm font-extrabold text-[var(--action-text)]">
            Repón esto primero
          </p>
        ) : null}
        <h3 className={`font-bold leading-tight ${isLead ? "text-2xl" : "text-lg"}`}>
          {task.product_name}
        </h3>
        <button
          type="button"
          aria-label={`Ver ${task.product_name} en el mapa, ${formatAisle(task.aisle)}`}
          aria-pressed={isSelected}
          onClick={() => onSelect(task.task_id)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 self-start text-left font-bold text-[var(--ink-primary)] underline decoration-[var(--border-strong)] underline-offset-4"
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
        />

        <div className={`flex gap-x-3 gap-y-2 ${isLead ? "flex-col" : "flex-wrap items-center justify-between"}`}>
          <p
            className={`flex items-center gap-1 text-sm ${
              task.urgency === "CRITICAL"
                ? "font-bold text-[var(--signal-critical)]"
                : task.urgency === "HIGH"
                  ? "font-bold text-[var(--signal-amber)]"
                  : "text-[var(--ink-secondary)]"
            }`}
          >
            {urgency.icon}
            {urgency.label}
          </p>
          <RestockAction
            observedStock={task.observed_shelf_stock}
            shelfCapacity={task.shelf_capacity}
            backroomStock={task.backroom_stock}
            assignmentStatus={task.assignment_status}
            isLoading={isLoading}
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
