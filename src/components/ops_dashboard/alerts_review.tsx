import { useCallback, useMemo, useReducer } from "react";
import type { ReactElement } from "react";
import { ClipboardCheck } from "lucide-react";
import type { HumanResolutionAction, ReconciliationAlert } from "../../gen/contracts";
import { useNativeDialog } from "../../hooks/use_native_dialog";
import { useGoodStockStore } from "../../lib/ws_store";
import { AlertCard } from "./alert_card";
import { AlertReviewDialog } from "./alert_review_dialog";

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

function isResolutionAction(value: string): value is HumanResolutionAction {
  return (
    value === "APPROVE_ADJUSTMENT" ||
    value === "MARK_RETURNED" ||
    value === "DISMISS"
  );
}

export function AlertsReview(): ReactElement {
  const alerts = useGoodStockStore((state) => state.alerts);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const reviewAlert = useGoodStockStore((state) => state.reviewAlert);

  const [dialogState, dispatch] = useReducer(reviewDialogReducer, {
    activeAlert: null,
    note: "",
  });

  const handleResolveDialog = useCallback(
    (outcome: string): void => {
      const targetAlert = dialogState.activeAlert;
      const noteText = dialogState.note.trim();
      dispatch({ type: "CLOSE" });
      if (targetAlert !== null && isResolutionAction(outcome)) {
        void reviewAlert(targetAlert.alert_id, outcome, noteText);
      }
    },
    [dialogState.activeAlert, dialogState.note, reviewAlert],
  );

  const { dialogRef, openDialog, handleDialogClose } =
    useNativeDialog(handleResolveDialog);

  const sortedAlerts = useMemo(() => {
    return [...alerts].sort((a, b) => {
      const aPending = a.status === "PENDING_REVIEW" ? 0 : 1;
      const bPending = b.status === "PENDING_REVIEW" ? 0 : 1;
      if (aPending !== bPending) {
        return aPending - bPending;
      }
      return b.created_at_ms - a.created_at_ms;
    });
  }, [alerts]);

  const pendingCount = useMemo(
    () => alerts.filter((alert) => alert.status === "PENDING_REVIEW").length,
    [alerts],
  );

  const handleOpenReview = useCallback(
    (alert: ReconciliationAlert): void => {
      dispatch({ type: "OPEN", alert });
      openDialog();
    },
    [openDialog],
  );

  const activeAisleLabel =
    dialogState.activeAlert !== null
      ? (productsBySku[dialogState.activeAlert.sku_id]?.aisle ??
        dialogState.activeAlert.bay_id)
      : "";

  return (
    <section
      aria-label="Diferencias de stock por verificar"
      className="flex flex-col gap-3 rounded-xl border p-4"
      style={{
        backgroundColor: "var(--surface-panel)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold" style={{ color: "var(--ink-primary)" }}>
          Diferencias de stock por verificar
        </h2>
        <span
          className="rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium"
          style={{
            backgroundColor:
              pendingCount > 0
                ? "color-mix(in srgb, var(--signal-amber) 14%, transparent)"
                : "var(--surface-elevated)",
            borderColor:
              pendingCount > 0
                ? "color-mix(in srgb, var(--signal-amber) 40%, var(--border-subtle))"
                : "var(--border-subtle)",
            color: pendingCount > 0 ? "var(--signal-amber)" : "var(--ink-secondary)",
          }}
        >
          {pendingCount} {pendingCount === 1 ? "pendiente" : "pendientes"}
        </span>
      </div>

      {sortedAlerts.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center"
          style={{
            backgroundColor: "var(--surface-elevated)",
            borderColor: "var(--border-strong)",
          }}
        >
          <ClipboardCheck
            className="size-6"
            aria-hidden="true"
            style={{ color: "var(--brand-green-text)" }}
          />
          <p className="max-w-md text-sm" style={{ color: "var(--ink-secondary)" }}>
            Sin diferencias pendientes
          </p>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {sortedAlerts.map((alert) => (
            <AlertCard
              key={alert.alert_id}
              alert={alert}
              aisleLabel={productsBySku[alert.sku_id]?.aisle ?? alert.bay_id}
              isSubmitting={pendingAction === `alert:${alert.alert_id}`}
              isActionBlocked={pendingAction !== null}
              onReview={handleOpenReview}
            />
          ))}
        </ul>
      )}

      <AlertReviewDialog
        dialogRef={dialogRef}
        activeAlert={dialogState.activeAlert}
        aisleLabel={activeAisleLabel}
        note={dialogState.note}
        onNoteChange={(note) => dispatch({ type: "SET_NOTE", note })}
        onClose={handleDialogClose}
      />
    </section>
  );
}
