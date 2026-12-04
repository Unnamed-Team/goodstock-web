import type { ReactElement } from "react";
import { PackageCheck } from "lucide-react";
import { useGoodStockStore } from "../../lib/ws_store";
import { PriorityQueueItem } from "./priority_queue_item";

export function PriorityQueue(): ReactElement {
  const allTasks = useGoodStockStore((state) => state.tasks);
  const status = useGoodStockStore((state) => state.connectionStatus);
  const selectedTaskId = useGoodStockStore((state) => state.selectedTaskId);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const selectTask = useGoodStockStore((state) => state.selectTask);
  const dispatchRestock = useGoodStockStore((state) => state.dispatchRestock);
  const cancelDispatch = useGoodStockStore((state) => state.cancelDispatch);
  const tasks = allTasks.filter((task) => task.units_to_restock > 0 || task.assignment_status !== "IDLE");

  return (
    <section
      aria-labelledby="priority-queue-heading"
      className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="priority-queue-heading"
          className="text-base font-semibold text-[var(--ink-primary)]"
        >
          Productos por reponer
        </h2>
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
          {tasks.length} {tasks.length === 1 ? "producto" : "productos"}
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 py-12 text-center">
          <PackageCheck className="size-8 text-[var(--brand-green-text)]" />
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            {status === "live" ? "No hay reposiciones pendientes" : "Esperando el inventario de la tienda…"}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {tasks.map((task) => (
            <PriorityQueueItem
              key={task.task_id}
              task={task}
              isSelected={selectedTaskId === task.task_id}
              isLoading={
                pendingAction === `dispatch:${task.sku_id}` ||
                pendingAction === `cancel:${task.sku_id}`
              }
              onSelect={selectTask}
              onDispatch={(skuId) => void dispatchRestock(skuId)}
              onCancelDispatch={(skuId) => void cancelDispatch(skuId)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
