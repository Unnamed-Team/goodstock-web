import { useCallback, useMemo } from "react";
import {
  canExecute,
  getAllowedAlertActions,
  getRestrictionNotice,
  type RoleMachineState,
} from "../lib/role_state_machine";
import { useGoodStockStore } from "../lib/ws_store";
import type {
  HumanResolutionAction,
  OperatorCapability,
  OperatorRole,
} from "../services/api_client";

export type OperatorAccessSnapshot = {
  state: RoleMachineState;
  role: OperatorRole;
  isLoading: boolean;
  isActive: boolean;
  isSupervisor: boolean;
  isRestocker: boolean;
  isPaused: boolean;
  can: (capability: OperatorCapability) => boolean;
  getRestrictionNotice: (capability: OperatorCapability) => string | null;
  allowedAlertActions: readonly HumanResolutionAction[];
};

export function useOperatorAccess(): OperatorAccessSnapshot {
  const roleMachine = useGoodStockStore((state) => state.roleMachine);

  const can = useCallback(
    (capability: OperatorCapability): boolean =>
      canExecute(roleMachine, capability),
    [roleMachine],
  );

  const restrictionNotice = useCallback(
    (capability: OperatorCapability): string | null =>
      getRestrictionNotice(roleMachine, capability),
    [roleMachine],
  );

  const allowedAlertActions = useMemo(
    () => getAllowedAlertActions(roleMachine),
    [roleMachine],
  );

  return {
    state: roleMachine.state,
    role: roleMachine.role,
    isLoading: roleMachine.state === "LOADING",
    isActive:
      roleMachine.state === "SUPERVISOR_ACTIVE" ||
      roleMachine.state === "RESTOCKER_ACTIVE",
    isSupervisor: roleMachine.state === "SUPERVISOR_ACTIVE",
    isRestocker: roleMachine.state === "RESTOCKER_ACTIVE",
    isPaused: roleMachine.state === "SHIFT_PAUSED",
    can,
    getRestrictionNotice: restrictionNotice,
    allowedAlertActions,
  };
}
