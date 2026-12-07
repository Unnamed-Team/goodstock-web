import type {
  HumanResolutionAction,
  OperatorAccessState,
  OperatorCapability,
  OperatorRole,
  OperatorSession,
} from "../services/api_client";

export type RoleMachineState = "LOADING" | OperatorAccessState;

export type RoleMachineContext = {
  readonly state: RoleMachineState;
  readonly role: OperatorRole;
  readonly active: boolean;
  readonly capabilities: readonly OperatorCapability[];
};

export type RoleMachineEvent =
  | { type: "HYDRATE_SESSION"; session: OperatorSession }
  | { type: "SWITCH_ROLE"; role: OperatorRole }
  | { type: "SET_SHIFT_ACTIVE"; active: boolean }
  | { type: "RESET" };

export const ALL_CAPABILITIES: readonly OperatorCapability[] = [
  "restock:dispatch",
  "alerts:confirm_return",
  "alerts:approve_adjustment",
  "alerts:dismiss",
  "catalog:create",
  "catalog:update",
  "catalog:delete",
  "catalog:upload_media",
  "settings:update",
  "scenarios:simulate",
  "scenarios:reset",
  "session:edit_store",
  "mcp:manage",
];

export const CAPABILITIES_BY_STATE: Record<
  OperatorAccessState,
  readonly OperatorCapability[]
> = {
  SUPERVISOR_ACTIVE: ALL_CAPABILITIES,
  RESTOCKER_ACTIVE: ["restock:dispatch", "alerts:confirm_return"],
  SHIFT_PAUSED: [],
};

export const CAPABILITY_DESCRIPTIONS: Record<OperatorCapability, string> = {
  "restock:dispatch": "Enviar y cancelar reposiciones",
  "alerts:confirm_return": "Confirmar retorno a góndola en alertas",
  "alerts:approve_adjustment": "Aprobar ajustes contables en alertas",
  "alerts:dismiss": "Descartar alertas sin ajuste",
  "catalog:create": "Añadir nuevos productos al inventario",
  "catalog:update": "Editar precios, ubicaciones o stock manual",
  "catalog:delete": "Eliminar productos del inventario",
  "catalog:upload_media": "Subir o cambiar fotos de productos",
  "settings:update": "Modificar parámetros de cámaras y espera",
  "scenarios:simulate": "Ejecutar simulaciones de prueba",
  "scenarios:reset": "Restablecer tienda de prueba",
  "session:edit_store": "Cambiar el nombre de la sucursal",
  "mcp:manage": "Administrar el servidor MCP y tokens IA",
};

export const INITIAL_ROLE_MACHINE: RoleMachineContext = {
  state: "LOADING",
  role: "SUPERVISOR",
  active: true,
  capabilities: [],
};

export function resolveAccessState(
  role: OperatorRole,
  active: boolean,
): OperatorAccessState {
  if (!active) {
    return "SHIFT_PAUSED";
  }
  return role === "RESTOCKER" ? "RESTOCKER_ACTIVE" : "SUPERVISOR_ACTIVE";
}

function resolveCapabilitiesFromState(
  state: OperatorAccessState,
  serverCapabilities?: readonly OperatorCapability[],
): readonly OperatorCapability[] {
  const localAllowed = CAPABILITIES_BY_STATE[state];
  if (serverCapabilities === undefined) {
    return localAllowed;
  }
  const serverSet = new Set(serverCapabilities);
  return localAllowed.filter((cap) => serverSet.has(cap));
}

export function transitionRoleMachine(
  current: RoleMachineContext,
  event: RoleMachineEvent,
): RoleMachineContext {
  switch (event.type) {
    case "RESET":
      return INITIAL_ROLE_MACHINE;
    case "HYDRATE_SESSION": {
      const nextState = resolveAccessState(
        event.session.role,
        event.session.active,
      );
      return {
        state: nextState,
        role: event.session.role,
        active: event.session.active,
        capabilities: resolveCapabilitiesFromState(
          nextState,
          event.session.capabilities,
        ),
      };
    }
    case "SWITCH_ROLE": {
      const nextState = resolveAccessState(event.role, current.active);
      return {
        state: nextState,
        role: event.role,
        active: current.active,
        capabilities: resolveCapabilitiesFromState(nextState),
      };
    }
    case "SET_SHIFT_ACTIVE": {
      const nextState = resolveAccessState(current.role, event.active);
      return {
        state: nextState,
        role: current.role,
        active: event.active,
        capabilities: resolveCapabilitiesFromState(nextState),
      };
    }
  }
}

export function canExecute(
  ctx: RoleMachineContext,
  capability: OperatorCapability,
): boolean {
  return ctx.state !== "LOADING" && ctx.capabilities.includes(capability);
}

export function getRestrictionNotice(
  ctx: RoleMachineContext,
  capability: OperatorCapability,
): string | null {
  if (ctx.state === "LOADING") {
    return "Cargando permisos de sesión...";
  }
  if (canExecute(ctx, capability)) {
    return null;
  }
  if (ctx.state === "SHIFT_PAUSED") {
    return "Turno en pausa. Reanuda tu turno en Sesión para operar.";
  }
  return "Acción disponible solo para Supervisor.";
}

export function capabilityForAlertAction(
  action: HumanResolutionAction,
): OperatorCapability {
  switch (action) {
    case "MARK_RETURNED":
      return "alerts:confirm_return";
    case "APPROVE_ADJUSTMENT":
      return "alerts:approve_adjustment";
    case "DISMISS":
      return "alerts:dismiss";
  }
}

export function getAllowedAlertActions(
  ctx: RoleMachineContext,
): readonly HumanResolutionAction[] {
  const candidates: readonly HumanResolutionAction[] = [
    "MARK_RETURNED",
    "APPROVE_ADJUSTMENT",
    "DISMISS",
  ];
  return candidates.filter((action) =>
    canExecute(ctx, capabilityForAlertAction(action)),
  );
}
