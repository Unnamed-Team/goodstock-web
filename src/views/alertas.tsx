"use client";

import { useCallback, useMemo, useReducer, useState, type ReactElement } from "react";
import { ClipboardCheck } from "lucide-react";
import { AlertCard } from "../components/ops_dashboard/alert_card";
import { AlertReviewDialog } from "../components/ops_dashboard/alert_review_dialog";
import { useNativeDialog } from "../hooks/use_native_dialog";
import { useGoodStockStore } from "../lib/ws_store";
import type { HumanResolutionAction, ReconciliationAlert } from "../services/api_client";

type AlertFilterTab = "pending" | "resolved" | "all";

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

export function AlertasPage(): ReactElement {
  const alerts = useGoodStockStore((state) => state.alerts);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const reviewAlert = useGoodStockStore((state) => state.reviewAlert);

  const [filterTab, setFilterTab] = useState<AlertFilterTab>("pending");
  const [dialogState, dispatch] = useReducer(reviewDialogReducer, {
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
      dispatch({ type: "CLOSE" });
    },
    [dialogState.activeAlert, dialogState.note, reviewAlert],
  );

  const { dialogRef, openDialog, handleDialogClose } =
    useNativeDialog(handleResolveDialog);

  const handleOpenReview = useCallback(
    (alert: ReconciliationAlert): void => {
      dispatch({ type: "OPEN", alert });
      openDialog();
    },
    [openDialog],
  );

  const pendingCount = useMemo(
    () => alerts.filter((alert) => alert.status === "PENDING_REVIEW").length,
    [alerts],
  );
  const resolvedCount = alerts.length - pendingCount;

  const filteredAlerts = useMemo(() => {
    const base = alerts.filter((alert) => {
      if (filterTab === "pending") {
        return alert.status === "PENDING_REVIEW";
      }
      if (filterTab === "resolved") {
        return alert.status !== "PENDING_REVIEW";
      }
      return true;
    });
    return [...base].sort((a, b) => {
      const aPending = a.status === "PENDING_REVIEW" ? 0 : 1;
      const bPending = b.status === "PENDING_REVIEW" ? 0 : 1;
      if (aPending !== bPending) {
        return aPending - bPending;
      }
      return b.created_at_ms - a.created_at_ms;
    });
  }, [alerts, filterTab]);

  const activeAisleLabel =
    dialogState.activeAlert !== null
      ? (productsBySku[dialogState.activeAlert.sku_id]?.aisle ??
        dialogState.activeAlert.bay_id)
      : "";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Alertas de conciliación
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            Diferencias detectadas entre góndola, registro contable y ventas en caja.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filtrar alertas"
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-1 text-xs"
        >
          {(
            [
              { id: "pending", label: `Por verificar (${pendingCount})` },
              { id: "resolved", label: `Resueltas (${resolvedCount})` },
              { id: "all", label: `Todas (${alerts.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`cursor-pointer rounded-md px-3 py-1.5 font-medium transition-colors ${
                filterTab === tab.id
                  ? "bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-panel)] px-4 py-12 text-center">
          <ClipboardCheck className="size-7 text-[var(--brand-green-text)]" />
          <p className="text-sm text-[var(--ink-secondary)]">
            No hay alertas en esta vista.
          </p>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {filteredAlerts.map((alert) => (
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
    </div>
  );
}
