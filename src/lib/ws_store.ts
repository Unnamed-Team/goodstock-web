import { create } from "zustand";
import type {
  ABMetrics,
  HealthResponse,
  HumanResolutionAction,
  MetricsHistoryPoint,
  OperatorSession,
  ProductSpec,
  ReconciliationAlert,
  RestockTask,
  ScenarioId,
  SkuInventoryState,
  StoreAnchorsContract,
  StoreSettings,
  UpdateSessionRequest,
  UpdateStoreSettingsRequest,
  WsEnvelope,
} from "../services/api_client";
import { GoodStockApiError } from "../services/api_client";
import {
  fetchAlerts,
  fetchApiHealth,
  fetchCatalogProducts,
  fetchInventory,
  fetchMetrics,
  fetchMetricsHistory,
  fetchOperatorSession,
  fetchStoreAnchors,
  fetchStoreSettings,
  fetchTasks,
  postCancelRestockDispatch,
  postDispatchRestock,
  postResetScenario,
  postReviewAlert,
  postSimulateRush,
  postStoreEvent,
  updateOperatorSession,
  updateStoreSettings,
} from "../services/operations_service";
import { GoodStockWsClient } from "../services/ws_client";
import type { WsConnectionState } from "../services/ws_client";
import { SIMULATOR_SCENARIO, useStoreSimulator } from "../stores/store_simulator";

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
  products: ProductSpec[];
  productsBySku: Record<string, ProductSpec>;
  anchors: StoreAnchorsContract | null;
  inventoryBySku: Record<string, SkuInventoryState>;
  tasks: RestockTask[];
  alerts: ReconciliationAlert[];
  metrics: ABMetrics | null;
  metricsHistory: MetricsHistoryPoint[];
  settings: StoreSettings | null;
  operatorSession: OperatorSession | null;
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
  saveSession: (request: UpdateSessionRequest) => Promise<void>;
  clearError: () => void;
};

const DEFAULT_PHANTOM_SKU = "SKU-PAN-COMPLETO";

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
    return `[${error.errorCode}] ${error.message}`;
  }
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return "Unexpected network error";
}

export const useGoodStockStore = create<GoodStockStoreState>((set, get) => {
  const wsClient = new GoodStockWsClient({
    getLastSeq: () => get().lastSeq,
    getScenarioId: () => get().scenarioId,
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
        if (envelope.scenario_id === SIMULATOR_SCENARIO) {
          useStoreSimulator.getState().reset();
        }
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
        metrics: envelope.metrics,
        metricsHistory: nextHistory,
        selectedTaskId: nextSelectedTaskId,
        lastShelfDrop: detectedDrop,
        connectionStatus: "live",
      });
    },
  });

  return {
    scenarioId: "sim_lider",
    connectionStatus: "offline",
    lastSeq: 0,
    products: [],
    productsBySku: {},
    anchors: null,
    inventoryBySku: {},
    tasks: [],
    alerts: [],
    metrics: null,
    metricsHistory: [],
    settings: null,
    operatorSession: null,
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
        const existingAnchors = get().anchors;
        const [
          products,
          inventory,
          tasks,
          alerts,
          metrics,
          anchors,
          metricsHistory,
          settings,
          operatorSession,
          apiHealth,
        ] = await Promise.all([
          fetchCatalogProducts(targetScenario),
          fetchInventory(targetScenario),
          fetchTasks(targetScenario),
          fetchAlerts(targetScenario),
          fetchMetrics(targetScenario),
          existingAnchors !== null
            ? Promise.resolve(existingAnchors)
            : fetchStoreAnchors(),
          fetchMetricsHistory(targetScenario),
          fetchStoreSettings(targetScenario),
          fetchOperatorSession(),
          fetchApiHealth(),
        ]);

        if (epoch !== wsClient.getEpoch()) {
          return;
        }

        set({
          products,
          productsBySku: indexProducts(products),
          anchors,
          inventoryBySku: indexInventory(inventory),
          tasks,
          alerts,
          metrics,
          metricsHistory,
          settings,
          operatorSession,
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
      set({ selectedBayId: bayId });
    },

    dispatchRestock: async (skuId: string): Promise<void> => {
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

    saveSession: async (request: UpdateSessionRequest): Promise<void> => {
      set({ pendingAction: "save_session", errorBanner: null });
      try {
        const operatorSession = await updateOperatorSession(request);
        set({ operatorSession });
      } catch (error: unknown) {
        set({ errorBanner: formatError(error) });
      } finally {
        set({ pendingAction: null });
      }
    },

    clearError: (): void => {
      set({ errorBanner: null });
    },
  };
});
