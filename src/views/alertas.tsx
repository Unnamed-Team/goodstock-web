"use client";

import { useCallback, useMemo, useReducer, useState, type ReactElement } from "react";
import { ClipboardCheck, Info } from "lucide-react";
import Link from "next/link";
import { AlertCard } from "../components/ops_dashboard/alert_card";
import { AlertReviewDialog } from "../components/ops_dashboard/alert_review_dialog";
import { useNativeDialog } from "../hooks/use_native_dialog";
import { useOperatorAccess } from "../hooks/use_operator_access";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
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

  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);
  const { can, isRestocker, allowedAlertActions } = useOperatorAccess();
  const canReviewAnyAlert = allowedAlertActions.length > 0;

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
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Alertas</h1>
          <p className="text-[var(--ink-secondary)]">
            Diferencias entre la góndola, el sistema y la caja.
          </p>
        </div>

        <div role="group" aria-label="Filtrar alertas" className="segmented">
          {(
            [
              { id: "pending", label: "Pendientes", count: pendingCount },
              { id: "resolved", label: "Resueltas", count: resolvedCount },
              { id: "all", label: "Todas", count: alerts.length },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filterTab === tab.id}
              onClick={() => setFilterTab(tab.id)}
              className="segment"
            >
              {tab.label} <span className="tabular-nums">{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      {isRestocker ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2 text-sm text-[var(--ink-secondary)]">
          <span className="flex items-center gap-2">
            <Info aria-hidden="true" className="size-4 shrink-0 text-[var(--ink-muted)]" />
            <span>
              Como Reponedor puedes confirmar retornos a góndola. Aprobar ajustes contables o descartar alertas requiere Supervisor.
            </span>
          </span>
          <Link
            href={APP_ROUTES.sesion}
            className="font-bold text-[var(--action-text)] underline underline-offset-4"
          >
            Cambiar rol
          </Link>
        </div>
      ) : null}

      {filteredAlerts.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-[var(--border-strong)] px-4 py-12 text-center">
          <ClipboardCheck aria-hidden="true" className="size-8 text-[var(--ink-secondary)]" />
          <p className="font-display text-lg font-bold">
            {connectionStatus !== "live"
              ? "Esperando las alertas"
              : filterTab === "pending"
                ? "No hay nada por verificar"
                : filterTab === "resolved"
                  ? "Todavía no hay alertas resueltas"
                  : "No hay alertas"}
          </p>
          <p className="max-w-sm text-[var(--ink-secondary)]">
            {connectionStatus !== "live"
              ? "Si no aparecen en unos segundos, revisa la red y vuelve a cargar la página."
              : "Si la góndola y el sistema no coinciden, la diferencia aparecerá aquí."}
          </p>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {filteredAlerts.map((alert, index) => (
            <AlertCard
              key={alert.alert_id}
              alert={alert}
              aisleLabel={productsBySku[alert.sku_id]?.aisle ?? alert.bay_id}
              isSubmitting={pendingAction === `alert:${alert.alert_id}`}
              isActionBlocked={pendingAction !== null || !canReviewAnyAlert}
              isLead={index === 0}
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
        canConfirmReturn={can("alerts:confirm_return")}
        canApproveAdjustment={can("alerts:approve_adjustment")}
        canDismiss={can("alerts:dismiss")}
        onNoteChange={(note) => dispatch({ type: "SET_NOTE", note })}
        onClose={handleDialogClose}
      />
    </div>
  );
}
