import { create } from "zustand";
import type {
  ABMetrics,
  ActiveShopperCart,
  CausalLink,
  CreateProductRequest,
  HealthResponse,
  HumanResolutionAction,
  McpConfigResponse,
  MetricsHistoryPoint,
  MisplacedItem,
  OperatorCapability,
  OperatorSession,
  ProductDeleteResponse,
  ProductImageUploadResponse,
  ProductMutationResponse,
  ProductSpec,
  ReconciliationAlert,
  RestockTask,
  ScenarioId,
  SkuInventoryState,
  StoreAnchorsContract,
  StoreSettings,
  UpdateMcpConfigRequest,
  UpdateProductRequest,
  UpdateSessionRequest,
  UpdateStoreSettingsRequest,
  WsEnvelope,
} from "../services/api_client";
import { GoodStockApiError } from "../services/api_client";
import {
  deleteProduct as deleteCatalogProduct,
  fetchActiveCarts,
  fetchAlerts,
  fetchApiHealth,
  fetchInventory,
  fetchMcpConfig,
  fetchMetrics,
  fetchMetricsHistory,
  fetchMisplacedItems,
  fetchOperatorSession,
  fetchStoreAnchors,
  fetchStoreSettings,
  fetchTasks,
  getCatalog,
  postCancelRestockDispatch,
  postCreateProduct,
  postDispatchRestock,
  postResetScenario,
  postReviewAlert,
  postSimulateRush,
  postStoreEvent,
  putUpdateProduct,
  revokeMcpToken as deleteWorkspaceMcpToken,
  rotateMcpToken as postRotateWorkspaceMcpToken,
  updateMcpConfig as putWorkspaceMcpConfig,
  updateOperatorSession,
  updateStoreSettings,
  uploadProductImage as uploadCatalogProductImage,
} from "../services/operations_service";
import { useStorefrontStore } from "../stores/storefront_store";
import { GoodStockWsClient } from "../services/ws_client";
import type { WsConnectionState } from "../services/ws_client";
import {
  INITIAL_ROLE_MACHINE,
  canExecute,
  capabilityForAlertAction,
  getRestrictionNotice,
  transitionRoleMachine,
  type RoleMachineContext,
} from "./role_state_machine";
import { ensureWorkspaceId, getStoredWorkspaceId } from "./workspace_session";

export type ConnectionStatus = WsConnectionState;

export type ShelfDropPulse = {
  seq: number;
  bayId: string;
  skuId: string;
};

export type GoodStockStoreState = {
  scenarioId: ScenarioId;
  connectionStatus: ConnectionStatus;
  lastSeq: number;
  storeName: string;
  causalLinks: CausalLink[];
  products: ProductSpec[];
  productsBySku: Record<string, ProductSpec>;
  anchors: StoreAnchorsContract | null;
  inventoryBySku: Record<string, SkuInventoryState>;
  tasks: RestockTask[];
  alerts: ReconciliationAlert[];
  activeCarts: ActiveShopperCart[];
  misplacedItems: MisplacedItem[];
  metrics: ABMetrics | null;
  metricsHistory: MetricsHistoryPoint[];
  settings: StoreSettings | null;
  mcpConfig: McpConfigResponse | null;
  freshMcpToken: string | null;
  operatorSession: OperatorSession | null;
  roleMachine: RoleMachineContext;
  apiHealth: HealthResponse | null;
  selectedTaskId: string | null;
  selectedBayId: string | null;
  lastShelfDrop: ShelfDropPulse | null;
  pendingAction: string | null;
  errorBanner: string | null;
  initialize: (scenarioId?: ScenarioId) => Promise<void>;
  disconnect: () => void;
  switchScenario: (nextScenario: ScenarioId) => Promise<void>;
  selectTask: (taskId: string | null) => void;
  selectBay: (bayId: string | null) => void;
  dispatchRestock: (skuId: string) => Promise<void>;
  cancelDispatch: (skuId: string) => Promise<void>;
  reviewAlert: (
    alertId: string,
    action: HumanResolutionAction,
    note: string,
  ) => Promise<void>;
  triggerRushHour: () => Promise<void>;
  injectPhantomStock: (skuId?: string) => Promise<void>;
  resetScenario: () => Promise<void>;
  refreshMetricsHistory: () => Promise<void>;
  refreshApiHealth: () => Promise<void>;
  saveSettings: (request: UpdateStoreSettingsRequest) => Promise<void>;
  saveMcpConfig: (request: UpdateMcpConfigRequest) => Promise<void>;
  rotateMcpToken: () => Promise<void>;
  revokeMcpToken: () => Promise<void>;
  clearFreshMcpToken: () => void;
  saveSession: (request: UpdateSessionRequest) => Promise<void>;
  refreshCatalog: () => Promise<void>;
  createProduct: (request: CreateProductRequest) => Promise<ProductMutationResponse>;
  updateProduct: (
    skuId: string,
    request: UpdateProductRequest,
  ) => Promise<ProductMutationResponse>;
  deleteProduct: (skuId: string) => Promise<ProductDeleteResponse>;
  uploadProductImage: (file: File) => Promise<ProductImageUploadResponse>;
  clearError: () => void;
};

const DEFAULT_PHANTOM_SKU = "SKU-PAN-COMPLETO";
const MCP_TOKEN_STORAGE_PREFIX = "goodstock:mcp_token:";

function readStoredMcpToken(workspaceId: string, expectedPrefix: string | null | undefined): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(`${MCP_TOKEN_STORAGE_PREFIX}${workspaceId}`);
    if (raw === null || raw.length === 0) {
      return null;
    }
    if (expectedPrefix && expectedPrefix.length >= 4) {
      const barePrefix = expectedPrefix.replace(/\.{3}$/, "");
      if (!raw.startsWith(barePrefix)) {
        return null;
      }
    }
    return raw;
  } catch {
    return null;
  }
}

function writeStoredMcpToken(workspaceId: string, token: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const key = `${MCP_TOKEN_STORAGE_PREFIX}${workspaceId}`;
    if (token === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, token);
    }
  } catch {
    void 0;
  }
}

function indexProducts(products: ProductSpec[]): Record<string, ProductSpec> {
  const bySku: Record<string, ProductSpec> = {};
  for (const product of products) {
    bySku[product.sku_id] = product;
  }
  return bySku;
}

function indexInventory(
  items: SkuInventoryState[],
): Record<string, SkuInventoryState> {
  const bySku: Record<string, SkuInventoryState> = {};
  for (const item of items) {
    bySku[item.sku_id] = item;
  }
  return bySku;
}

function formatError(error: unknown): string {
  if (error instanceof GoodStockApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return "No se pudo conectar con el servidor. Intenta nuevamente.";
}

function assertCapabilityOrReport(
  roleMachine: RoleMachineContext,
  capability: OperatorCapability,
  setError: (message: string) => void,
): boolean {
  if (canExecute(roleMachine, capability)) {
    return true;
  }
  const notice =
    getRestrictionNotice(roleMachine, capability) ??
    "Acción no permitida para el rol actual.";
  setError(notice);
  return false;
}

export const useGoodStockStore = create<GoodStockStoreState>((set, get) => {
  const wsClient = new GoodStockWsClient({
    getLastSeq: () => get().lastSeq,
    getScenarioId: () => get().scenarioId,
    getWorkspaceId: () => getStoredWorkspaceId(),
    onStatusChange: (connectionStatus) => set({ connectionStatus }),
    onEnvelope: (envelope: WsEnvelope): void => {
      const currentState = get();
      if (envelope.scenario_id !== currentState.scenarioId) {
        return;
      }

      const currentSeq = currentState.lastSeq;
      if (
        envelope.frame_type !== "STATE_SNAPSHOT" &&
        envelope.frame_type !== "SCENARIO_RESET" &&
        currentSeq > 0 &&
        envelope.seq > currentSeq + 1
      ) {
        wsClient.sendSnapshotRequest(envelope.scenario_id, currentSeq);
      }

      const nextInventoryMap = indexInventory(envelope.inventory);
      let detectedDrop: ShelfDropPulse | null = currentState.lastShelfDrop;
      if (envelope.frame_type === "INVENTORY_UPDATED") {
        for (const nextItem of envelope.inventory) {
          const prevItem = currentState.inventoryBySku[nextItem.sku_id];
          if (
            prevItem !== undefined &&
            nextItem.observed_shelf_stock < prevItem.observed_shelf_stock
          ) {
            const product = currentState.productsBySku[nextItem.sku_id];
            if (product !== undefined) {
              detectedDrop = {
                seq: envelope.seq,
                bayId: product.bay_id,
                skuId: nextItem.sku_id,
              };
              break;
            }
          }
        }
      } else if (envelope.frame_type === "SCENARIO_RESET") {
        detectedDrop = null;
      }

      const nextSelectedTaskId =
        currentState.selectedTaskId !== null &&
        envelope.tasks.some((task) => task.task_id === currentState.selectedTaskId)
          ? currentState.selectedTaskId
          : null;

      const nextTotalCbar = envelope.tasks.reduce((sum, task) => sum + task.total_cbar_clp, 0);
      const nextHistory =
        envelope.frame_type === "SCENARIO_RESET"
          ? []
          : envelope.seq > currentState.lastSeq
            ? [
                ...currentState.metricsHistory,
                {
                  scenario_id: envelope.scenario_id,
                  seq: envelope.seq,
                  ts_ms: envelope.sent_at_ms,
                  erp_blind_stockouts: envelope.metrics.erp_blind_stockouts,
                  erp_lost_revenue_clp: envelope.metrics.erp_lost_revenue_clp,
                  goodstock_rescued_revenue_clp:
                    envelope.metrics.goodstock_rescued_revenue_clp,
                  completed_restocks: envelope.metrics.completed_restocks,
                  total_cbar_clp: nextTotalCbar,
                },
              ].slice(-60)
            : currentState.metricsHistory;

      set({
        lastSeq: envelope.seq,
        inventoryBySku: nextInventoryMap,
        tasks: envelope.tasks,
        alerts: envelope.alerts,
        activeCarts: envelope.active_carts,
        misplacedItems: envelope.misplaced_items,
        metrics: envelope.metrics,
        metricsHistory: nextHistory,
        selectedTaskId: nextSelectedTaskId,
        lastShelfDrop: detectedDrop,
        connectionStatus: "live",
      });

      if (
        envelope.frame_type === "CATALOG_UPDATED" ||
        envelope.frame_type === "SCENARIO_RESET"
      ) {
        void get().refreshCatalog();
      }
    },
  });

  return {
    scenarioId: "sim_lider",
    connectionStatus: "offline",
    lastSeq: 0,
    storeName: "Cuadra",
    causalLinks: [],
    products: [],
    productsBySku: {},
    anchors: null,
    inventoryBySku: {},
    tasks: [],
    alerts: [],
    activeCarts: [],
    misplacedItems: [],
    metrics: null,
    metricsHistory: [],
    settings: null,
    mcpConfig: null,
    freshMcpToken: null,
    operatorSession: null,
    roleMachine: INITIAL_ROLE_MACHINE,
    apiHealth: null,
    selectedTaskId: null,
    selectedBayId: null,
    lastShelfDrop: null,
    pendingAction: null,
    errorBanner: null,

    initialize: async (scenarioId?: ScenarioId): Promise<void> => {
      const targetScenario = scenarioId ?? get().scenarioId;
      const epoch = wsClient.advanceEpoch();

      set({
        scenarioId: targetScenario,
        connectionStatus: "connecting",
        errorBanner: null,
      });

      try {
        await ensureWorkspaceId();
        if (epoch !== wsClient.getEpoch()) {
          return;
        }
        const existingAnchors = get().anchors;
        const [
          catalog,
          inventory,
          tasks,
          alerts,
          metrics,
          anchors,
          metricsHistory,
          settings,
          mcpConfig,
          operatorSession,
          apiHealth,
          activeCarts,
          misplacedItems,
        ] = await Promise.all([
          getCatalog(),
          fetchInventory(targetScenario),
          fetchTasks(targetScenario),
          fetchAlerts(targetScenario),
          fetchMetrics(targetScenario),
          existingAnchors !== null
            ? Promise.resolve(existingAnchors)
            : fetchStoreAnchors(),
          fetchMetricsHistory(targetScenario),
          fetchStoreSettings(targetScenario),
          fetchMcpConfig(),
          fetchOperatorSession(),
          fetchApiHealth(),
          fetchActiveCarts(targetScenario),
          fetchMisplacedItems(targetScenario),
        ]);

        if (epoch !== wsClient.getEpoch()) {
          return;
        }

        let resolvedMcpConfig = mcpConfig;
        let restoredMcpToken = resolvedMcpConfig.has_token
          ? readStoredMcpToken(
              resolvedMcpConfig.workspace_id,
              resolvedMcpConfig.token_prefix,
            )
          : null;

        if (
          !resolvedMcpConfig.has_token &&
          operatorSession.capabilities.includes("mcp:manage")
        ) {
          try {
            const provisioned = await postRotateWorkspaceMcpToken();
            if (epoch !== wsClient.getEpoch()) {
              return;
            }
            writeStoredMcpToken(
              provisioned.config.workspace_id,
              provisioned.token,
            );
            resolvedMcpConfig = provisioned.config;
            restoredMcpToken = provisioned.token;
          } catch {
            void 0;
          }
        }

        set({
          storeName: catalog.store_name,
          causalLinks: catalog.causal_links,
          products: catalog.products,
          productsBySku: indexProducts(catalog.products),
          anchors,
          inventoryBySku: indexInventory(inventory),
          tasks,
          alerts,
          activeCarts,
          misplacedItems,
          metrics,
          metricsHistory,
          settings,
          mcpConfig: resolvedMcpConfig,
          freshMcpToken: restoredMcpToken,
          operatorSession,
          roleMachine: transitionRoleMachine(get().roleMachine, {
            type: "HYDRATE_SESSION",
            session: operatorSession,
          }),
          apiHealth,
        });
      } catch (error: unknown) {
        if (epoch !== wsClient.getEpoch()) {
          return;
        }
        set({ errorBanner: formatError(error) });
      }

      if (epoch === wsClient.getEpoch() && !wsClient.isManualDisconnect()) {
        wsClient.connect(targetScenario, epoch);
      }
    },

    disconnect: (): void => {
      wsClient.disconnect();
    },

    switchScenario: async (nextScenario: ScenarioId): Promise<void> => {
      wsClient.advanceEpoch();

      set({
        scenarioId: nextScenario,
        lastSeq: 0,
        inventoryBySku: {},
        tasks: [],
        alerts: [],
        activeCarts: [],
        misplacedItems: [],
        metrics: null,
        selectedTaskId: null,
        selectedBayId: null,
        lastShelfDrop: null,
        errorBanner: null,
        connectionStatus: "connecting",
      });

      await get().initialize(nextScenario);
    },

    selectTask: (taskId: string | null): void => {
      if (taskId === null) {
        set({ selectedTaskId: null });
        return;
      }
      const matched = get().tasks.find((task) => task.task_id === taskId);
      if (matched) {
        set({ selectedTaskId: taskId, selectedBayId: matched.bay_id });
        return;
      }
      set({ selectedTaskId: taskId });
    },

    selectBay: (bayId: string | null): void => {
      set({ selectedBayId: bayId, selectedTaskId: null });
    },

    dispatchRestock: async (skuId: string): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "restock:dispatch",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: `dispatch:${skuId}`, errorBanner: null });
      try {
        await postDispatchRestock(skuId, {
          scenario_id: get().scenarioId,
        });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    cancelDispatch: async (skuId: string): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "restock:dispatch",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: `cancel:${skuId}`, errorBanner: null });
      try {
        await postCancelRestockDispatch(skuId, {
          scenario_id: get().scenarioId,
        });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    reviewAlert: async (
      alertId: string,
      action: HumanResolutionAction,
      note: string,
    ): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          capabilityForAlertAction(action),
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: `alert:${alertId}`, errorBanner: null });
      try {
        await postReviewAlert(alertId, {
          scenario_id: get().scenarioId,
          action,
          note,
        });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    triggerRushHour: async (): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "scenarios:simulate",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: "simulate_rush", errorBanner: null });
      try {
        await postSimulateRush(get().scenarioId);
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    injectPhantomStock: async (skuId?: string): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "scenarios:simulate",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      const targetSku = skuId ?? DEFAULT_PHANTOM_SKU;
      set({ pendingAction: `phantom:${targetSku}`, errorBanner: null });
      try {
        await postStoreEvent({
          event_id: crypto.randomUUID(),
          scenario_id: get().scenarioId,
          sku_id: targetSku,
          event_type: "PHANTOM_INJECTED",
          quantity: 1,
          confidence: 0.42,
          camera_id: null,
          reservation_id: null,
          timestamp_ms: Date.now(),
        });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    resetScenario: async (): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "scenarios:reset",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: "reset_scenario", errorBanner: null });
      try {
        await postResetScenario(get().scenarioId);
        set({
          selectedTaskId: null,
          selectedBayId: null,
          lastShelfDrop: null,
          metricsHistory: [],
        });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    refreshMetricsHistory: async (): Promise<void> => {
      try {
        const metricsHistory = await fetchMetricsHistory(get().scenarioId);
        set({ metricsHistory });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      }
    },

    refreshApiHealth: async (): Promise<void> => {
      try {
        const apiHealth = await fetchApiHealth();
        set({ apiHealth });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      }
    },

    saveSettings: async (request: UpdateStoreSettingsRequest): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "settings:update",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: "save_settings", errorBanner: null });
      try {
        const settings = await updateStoreSettings(request);
        set({ settings });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    saveMcpConfig: async (request: UpdateMcpConfigRequest): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "mcp:manage",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: "save_mcp_config", errorBanner: null });
      try {
        const mcpConfig = await putWorkspaceMcpConfig(request);
        set({ mcpConfig });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    rotateMcpToken: async (): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "mcp:manage",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: "rotate_mcp_token", errorBanner: null });
      try {
        const result = await postRotateWorkspaceMcpToken();
        writeStoredMcpToken(result.config.workspace_id, result.token);
        set({
          mcpConfig: result.config,
          freshMcpToken: result.token,
        });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    revokeMcpToken: async (): Promise<void> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "mcp:manage",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        return;
      }
      set({ pendingAction: "revoke_mcp_token", errorBanner: null });
      try {
        const mcpConfig = await deleteWorkspaceMcpToken();
        writeStoredMcpToken(mcpConfig.workspace_id, null);
        set({
          mcpConfig,
          freshMcpToken: null,
        });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    clearFreshMcpToken: (): void => {
      set({ freshMcpToken: null });
    },

    saveSession: async (request: UpdateSessionRequest): Promise<void> => {
      set({ pendingAction: "save_session", errorBanner: null });
      try {
        const operatorSession = await updateOperatorSession(request);
        set((state) => ({
          operatorSession,
          roleMachine: transitionRoleMachine(state.roleMachine, {
            type: "HYDRATE_SESSION",
            session: operatorSession,
          }),
        }));
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    refreshCatalog: async (): Promise<void> => {
      try {
        const catalog = await getCatalog();
        set({
          storeName: catalog.store_name,
          causalLinks: catalog.causal_links,
          products: catalog.products,
          productsBySku: indexProducts(catalog.products),
        });
        useStorefrontStore.getState().syncCatalogProducts(catalog.products);
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      }
    },

    createProduct: async (
      request: CreateProductRequest,
    ): Promise<ProductMutationResponse> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "catalog:create",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        throw new GoodStockApiError(
          403,
          "FORBIDDEN_ROLE_ACTION",
          getRestrictionNotice(get().roleMachine, "catalog:create") ??
            "Acción disponible solo para Supervisor.",
        );
      }
      set({ pendingAction: "create_product", errorBanner: null });
      try {
        const result = await postCreateProduct(request);
        set((state) => {
          const exists = state.products.some(
            (item) => item.sku_id === result.product.sku_id,
          );
          const nextProducts = exists
            ? state.products.map((item) =>
                item.sku_id === result.product.sku_id ? result.product : item,
              )
            : [...state.products, result.product];
          return {
            products: nextProducts,
            productsBySku: indexProducts(nextProducts),
            inventoryBySku: {
              ...state.inventoryBySku,
              [result.product.sku_id]: result.state,
            },
          };
        });
        void get().refreshCatalog();
        return result;
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
        throw error;
      } finally {
        set({ pendingAction: null });
      }
    },

    updateProduct: async (
      skuId: string,
      request: UpdateProductRequest,
    ): Promise<ProductMutationResponse> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "catalog:update",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        throw new GoodStockApiError(
          403,
          "FORBIDDEN_ROLE_ACTION",
          getRestrictionNotice(get().roleMachine, "catalog:update") ??
            "Acción disponible solo para Supervisor.",
        );
      }
      set({ pendingAction: `update:${skuId}`, errorBanner: null });
      try {
        const result = await putUpdateProduct(skuId, request);
        set((state) => {
          const nextProducts = state.products.map((item) =>
            item.sku_id === skuId ? result.product : item,
          );
          useStorefrontStore.getState().syncCatalogProducts(nextProducts);
          return {
            products: nextProducts,
            productsBySku: indexProducts(nextProducts),
            inventoryBySku: {
              ...state.inventoryBySku,
              [skuId]: result.state,
            },
          };
        });
        return result;
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
        throw error;
      } finally {
        set({ pendingAction: null });
      }
    },

    deleteProduct: async (skuId: string): Promise<ProductDeleteResponse> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "catalog:delete",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        throw new GoodStockApiError(
          403,
          "FORBIDDEN_ROLE_ACTION",
          getRestrictionNotice(get().roleMachine, "catalog:delete") ??
            "Acción disponible solo para Supervisor.",
        );
      }
      set({ pendingAction: `delete:${skuId}`, errorBanner: null });
      try {
        const result = await deleteCatalogProduct(skuId, get().scenarioId);
        set((state) => {
          const nextProducts = state.products.filter(
            (item) => item.sku_id !== skuId,
          );
          const nextInventory = { ...state.inventoryBySku };
          delete nextInventory[skuId];
          useStorefrontStore.getState().syncCatalogProducts(nextProducts);
          return {
            products: nextProducts,
            productsBySku: indexProducts(nextProducts),
            inventoryBySku: nextInventory,
          };
        });
        return result;
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
        throw error;
      } finally {
        set({ pendingAction: null });
      }
    },

    uploadProductImage: async (
      file: File,
    ): Promise<ProductImageUploadResponse> => {
      if (
        !assertCapabilityOrReport(
          get().roleMachine,
          "catalog:upload_media",
          (errorBanner) => set({ errorBanner }),
        )
      ) {
        throw new GoodStockApiError(
          403,
          "FORBIDDEN_ROLE_ACTION",
          getRestrictionNotice(get().roleMachine, "catalog:upload_media") ??
            "Acción disponible solo para Supervisor.",
        );
      }
      return await uploadCatalogProductImage(file);
    },

    clearError: (): void => {
      set({ errorBanner: null });
    },
  };
});
