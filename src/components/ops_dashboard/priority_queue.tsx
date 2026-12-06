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

  const leadId = tasks.find(
    (task) =>
      task.assignment_status === "IDLE" &&
      task.backroom_stock > 0 &&
      task.observed_shelf_stock < task.shelf_capacity,
  )?.task_id;

  const emptyState =
    status === "live"
      ? {
          title: "No hay nada que reponer",
          hint: "Cuando una góndola baje, el producto aparecerá aquí.",
        }
      : status === "offline"
        ? {
            title: "Sin conexión con la tienda",
            hint: "Revisa la red del equipo y vuelve a cargar la página.",
          }
        : {
            title: "Conectando con la tienda",
            hint: "Los productos por reponer aparecerán en unos segundos. Si tarda, vuelve a cargar la página.",
          };

  return (
    <section aria-labelledby="priority-queue-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h1 id="priority-queue-heading" className="text-2xl font-extrabold">
          Qué reponer
        </h1>
        {tasks.length > 0 ? (
          <p className="text-[var(--ink-secondary)]">
            {tasks.length} {tasks.length === 1 ? "producto" : "productos"}, lo más urgente primero
          </p>
        ) : null}
      </div>

      {tasks.length > 0 && status !== "live" ? (
        <p
          role="status"
          className="rounded-md bg-[var(--attention-soft)] px-3 py-2 text-sm text-[var(--attention-soft-ink)]"
        >
          Sin actualización en vivo. Las cantidades pueden estar atrasadas; confirma en la góndola.
        </p>
      ) : null}

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-[var(--border-strong)] px-4 py-12 text-center">
          <PackageCheck aria-hidden="true" className="size-8 text-[var(--ink-secondary)]" />
          <p className="font-display text-lg font-extrabold">{emptyState.title}</p>
          <p className="max-w-sm text-[var(--ink-secondary)]">{emptyState.hint}</p>
        </div>
      ) : (
        <ol className="flex flex-col gap-2.5">
          {tasks.map((task) => (
            <PriorityQueueItem
              key={task.task_id}
              task={task}
              isLead={task.task_id === leadId}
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
        </ol>
      )}
    </section>
  );
}
