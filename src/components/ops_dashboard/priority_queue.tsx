import { useCallback, useMemo, useReducer, type ReactElement } from "react";
import { PackageCheck } from "lucide-react";
import { useNativeDialog } from "../../hooks/use_native_dialog";
import { useOperatorAccess } from "../../hooks/use_operator_access";
import { useGoodStockStore } from "../../lib/ws_store";
import type {
  HumanResolutionAction,
  ReconciliationAlert,
  RestockTask,
} from "../../services/api_client";
import { AlertReviewDialog } from "./alert_review_dialog";
import { PriorityQueueItem } from "./priority_queue_item";

type QueueCategory = {
  id: string;
  label: string;
  dotClass: string;
  items: RestockTask[];
};

type ReviewDialogState = {
  activeAlert: ReconciliationAlert | null;
  note: string;
};

type ReviewDialogAction =
  | { type: "OPEN"; alert: ReconciliationAlert }
  | { type: "SET_NOTE"; note: string }
  | { type: "CLOSE" };

function reviewDialogReducer(
  state: ReviewDialogState,
  action: ReviewDialogAction,
): ReviewDialogState {
  switch (action.type) {
    case "OPEN":
      return { activeAlert: action.alert, note: "" };
    case "SET_NOTE":
      return { ...state, note: action.note };
    case "CLOSE":
      return { activeAlert: null, note: "" };
  }
}

export function PriorityQueue(): ReactElement {
  const allTasks = useGoodStockStore((state) => state.tasks);
  const alerts = useGoodStockStore((state) => state.alerts);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);
  const status = useGoodStockStore((state) => state.connectionStatus);
  const selectedTaskId = useGoodStockStore((state) => state.selectedTaskId);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const selectTask = useGoodStockStore((state) => state.selectTask);
  const dispatchRestock = useGoodStockStore((state) => state.dispatchRestock);
  const cancelDispatch = useGoodStockStore((state) => state.cancelDispatch);
  const reviewAlert = useGoodStockStore((state) => state.reviewAlert);
  const { can, allowedAlertActions } = useOperatorAccess();
  const canDispatchRestock = can("restock:dispatch");
  const canReviewAnyAlert = allowedAlertActions.length > 0;

  const [dialogState, dispatchDialog] = useReducer(reviewDialogReducer, {
    activeAlert: null,
    note: "",
  });

  const handleResolveDialog = useCallback(
    (outcome: string): void => {
      const currentAlert = dialogState.activeAlert;
      if (
        currentAlert !== null &&
        (outcome === "APPROVE_ADJUSTMENT" ||
          outcome === "MARK_RETURNED" ||
          outcome === "DISMISS")
      ) {
        void reviewAlert(
          currentAlert.alert_id,
          outcome as HumanResolutionAction,
          dialogState.note,
        );
      }
      dispatchDialog({ type: "CLOSE" });
    },
    [dialogState.activeAlert, dialogState.note, reviewAlert],
  );

  const { dialogRef, openDialog, handleDialogClose } = useNativeDialog(handleResolveDialog);

  const pendingAlertsBySku = useMemo((): Map<string, ReconciliationAlert[]> => {
    const map = new Map<string, ReconciliationAlert[]>();
    for (const alert of alerts) {
      if (alert.status !== "PENDING_REVIEW") {
        continue;
      }
      const list = map.get(alert.sku_id);
      if (list !== undefined) {
        list.push(alert);
      } else {
        map.set(alert.sku_id, [alert]);
      }
    }
    return map;
  }, [alerts]);

  const handleReviewAlertForSku = useCallback(
    (skuId: string): void => {
      const list = pendingAlertsBySku.get(skuId);
      const firstAlert = list?.[0];
      if (firstAlert === undefined) {
        return;
      }
      dispatchDialog({ type: "OPEN", alert: firstAlert });
      openDialog();
    },
    [openDialog, pendingAlertsBySku],
  );

  const tasks = useMemo(
    () =>
      allTasks.filter(
        (task) => task.units_to_restock > 0 || task.assignment_status !== "IDLE",
      ),
    [allTasks],
  );

  const leadId = useMemo(
    () =>
      tasks.find(
        (task) =>
          task.assignment_status === "IDLE" &&
          task.backroom_stock > 0 &&
          task.observed_shelf_stock < task.shelf_capacity,
      )?.task_id,
    [tasks],
  );

  const categories = useMemo((): QueueCategory[] => {
    const immediate: RestockTask[] = [];
    const soon: RestockTask[] = [];
    const regular: RestockTask[] = [];

    for (const task of tasks) {
      if (task.task_id === leadId || task.urgency === "CRITICAL") {
        immediate.push(task);
      } else if (task.urgency === "HIGH") {
        soon.push(task);
      } else {
        regular.push(task);
      }
    }

    const groups: QueueCategory[] = [
      {
        id: "immediate",
        label: "Prioridad inmediata",
        dotClass: "bg-[var(--critical-solid)]",
        items: immediate,
      },
      {
        id: "soon",
        label: "Reponer pronto",
        dotClass: "bg-[var(--attention)]",
        items: soon,
      },
      {
        id: "regular",
        label: "Reposición regular",
        dotClass: "bg-[var(--border-strong)]",
        items: regular,
      },
    ];
    return groups.filter((group) => group.items.length > 0);
  }, [leadId, tasks]);

  const activeAisleLabel =
    dialogState.activeAlert !== null
      ? (productsBySku[dialogState.activeAlert.sku_id]?.aisle ??
        dialogState.activeAlert.bay_id)
      : "";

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
    <section aria-labelledby="priority-queue-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h1 id="priority-queue-heading" className="text-2xl font-bold">
          Qué reponer
        </h1>
        {tasks.length > 0 ? (
          <p className="text-sm text-[var(--ink-secondary)]">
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
          <p className="font-display text-lg font-bold">{emptyState.title}</p>
          <p className="max-w-sm text-[var(--ink-secondary)]">{emptyState.hint}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {categories.map((category) => (
            <div key={category.id} className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${category.dotClass}`}
                />
                <h2 className="text-sm font-bold text-[var(--ink-secondary)]">
                  {category.label}
                </h2>
                <span className="tabular-nums text-xs font-semibold text-[var(--ink-muted)]">
                  ({category.items.length})
                </span>
              </div>
              <ol className="flex flex-col gap-2.5">
                {category.items.map((task) => {
                  const skuAlerts = pendingAlertsBySku.get(task.sku_id);
                  return (
                    <PriorityQueueItem
                      key={task.task_id}
                      task={task}
                      isLead={task.task_id === leadId}
                      isSelected={selectedTaskId === task.task_id}
                      isLoading={
                        pendingAction === `dispatch:${task.sku_id}` ||
                        pendingAction === `cancel:${task.sku_id}`
                      }
                      canDispatch={canDispatchRestock}
                      canReviewAlerts={canReviewAnyAlert}
                      pendingAlertCount={skuAlerts?.length ?? 0}
                      onSelect={selectTask}
                      onDispatch={(skuId) => void dispatchRestock(skuId)}
                      onCancelDispatch={(skuId) => void cancelDispatch(skuId)}
                      onReviewAlert={handleReviewAlertForSku}
                    />
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}

      <AlertReviewDialog
        dialogRef={dialogRef}
        activeAlert={dialogState.activeAlert}
        aisleLabel={activeAisleLabel}
        note={dialogState.note}
        canConfirmReturn={can("alerts:confirm_return")}
        canApproveAdjustment={can("alerts:approve_adjustment")}
        canDismiss={can("alerts:dismiss")}
        onNoteChange={(note) => dispatchDialog({ type: "SET_NOTE", note })}
        onClose={handleDialogClose}
      />
    </section>
  );
}
