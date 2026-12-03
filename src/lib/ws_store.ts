import { create } from "zustand";
import type {
  ABMetrics,
  HumanResolutionAction,
  ProductSpec,
  ReconciliationAlert,
  RestockTask,
  ScenarioId,
  SkuInventoryState,
  StoreAnchorsContract,
  WsEnvelope,
} from "../gen/contracts";
import {
  fetchAlerts,
  fetchCatalogProducts,
  fetchInventory,
  fetchMetrics,
  fetchStoreAnchors,
  fetchTasks,
  postCompleteRestock,
  postResetScenario,
  postReviewAlert,
  postSimulateRush,
  postStoreEvent,
} from "../services/operations_service";
import { GoodStockWsClient } from "../services/ws_client";
import type { WsConnectionState } from "../services/ws_client";

export type ConnectionStatus = WsConnectionState;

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
  selectedTaskId: string | null;
  selectedBayId: string | null;
  pendingAction: string | null;
  errorBanner: string | null;
  initialize: (scenarioId?: ScenarioId) => Promise<void>;
  disconnect: () => void;
  switchScenario: (nextScenario: ScenarioId) => Promise<void>;
  selectTask: (taskId: string | null) => void;
  selectBay: (bayId: string | null) => void;
  completeRestock: (skuId: string, quantity?: number) => Promise<void>;
  reviewAlert: (
    alertId: string,
    action: HumanResolutionAction,
    note: string,
  ) => Promise<void>;
  triggerRushHour: () => Promise<void>;
  injectPhantomStock: (skuId?: string) => Promise<void>;
  resetScenario: () => Promise<void>;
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

      const nextSelectedTaskId =
        currentState.selectedTaskId !== null &&
        envelope.tasks.some((task) => task.task_id === currentState.selectedTaskId)
          ? currentState.selectedTaskId
          : null;

      set({
        lastSeq: envelope.seq,
        inventoryBySku: indexInventory(envelope.inventory),
        tasks: envelope.tasks,
        alerts: envelope.alerts,
        metrics: envelope.metrics,
        selectedTaskId: nextSelectedTaskId,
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
    selectedTaskId: null,
    selectedBayId: null,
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
        const [products, inventory, tasks, alerts, metrics, anchors] =
          await Promise.all([
            fetchCatalogProducts(targetScenario),
            fetchInventory(targetScenario),
            fetchTasks(targetScenario),
            fetchAlerts(targetScenario),
            fetchMetrics(targetScenario),
            existingAnchors !== null
              ? Promise.resolve(existingAnchors)
              : fetchStoreAnchors(),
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

    completeRestock: async (skuId: string, quantity?: number): Promise<void> => {
      set({ pendingAction: `restock:${skuId}`, errorBanner: null });
      try {
        await postCompleteRestock(skuId, {
          scenario_id: get().scenarioId,
          quantity: quantity ?? null,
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
        set({ selectedTaskId: null, selectedBayId: null });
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
