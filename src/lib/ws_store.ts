import { decode, encode } from "@msgpack/msgpack";
import { create } from "zustand";
import { WsEnvelopeSchema } from "../gen/contracts";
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
  WsInboundTelemetry,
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
} from "./api_client";

export type ConnectionStatus = "connecting" | "live" | "reconnecting" | "offline";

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

const BASE_BACKOFF_MS = 750;
const MAX_BACKOFF_MS = 5000;
const DEFAULT_PHANTOM_SKU = "SKU-PAN-COMPLETO";

let activeSocket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempt = 0;
let manualDisconnect = false;
let connectionEpoch = 0;

function computeBackoffMs(attempt: number): number {
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, attempt));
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
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return "Unexpected network error";
}

function buildWsUrl(scenarioId: ScenarioId, lastSeq: number): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws/${encodeURIComponent(scenarioId)}?last_seq=${lastSeq}`;
}

function clearReconnectTimer(): void {
  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function closeActiveSocket(): void {
  clearReconnectTimer();
  if (activeSocket !== null) {
    const socket = activeSocket;
    activeSocket = null;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    if (
      socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING
    ) {
      socket.close(1000, "client_disconnect");
    }
  }
}

export const useGoodStockStore = create<GoodStockStoreState>((set, get) => {
  const applyEnvelope = (envelope: WsEnvelope, socket: WebSocket): void => {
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
      const resyncPayload: WsInboundTelemetry = {
        kind: "REQUEST_SNAPSHOT",
        scenario_id: envelope.scenario_id,
        last_seq: currentSeq,
      };
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(encode(resyncPayload));
      }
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
  };

  const connectSocket = (scenarioId: ScenarioId, epoch: number): void => {
    if (epoch !== connectionEpoch || manualDisconnect) {
      return;
    }

    closeActiveSocket();
    const url = buildWsUrl(scenarioId, get().lastSeq);
    const socket = new WebSocket(url);
    socket.binaryType = "arraybuffer";
    activeSocket = socket;

    socket.onopen = (): void => {
      if (epoch !== connectionEpoch) {
        socket.close(1000, "stale_connection");
        return;
      }
      reconnectAttempt = 0;
      set({ connectionStatus: "live" });
    };

    socket.onmessage = (event: MessageEvent): void => {
      if (epoch !== connectionEpoch) {
        return;
      }
      if (!(event.data instanceof ArrayBuffer)) {
        return;
      }
      try {
        const decoded: unknown = decode(new Uint8Array(event.data));
        const parsed = WsEnvelopeSchema.safeParse(decoded);
        if (!parsed.success) {
          return;
        }
        applyEnvelope(parsed.data, socket);
      } catch {
        return;
      }
    };

    socket.onerror = (): void => {
      if (epoch !== connectionEpoch) {
        return;
      }
      if (!manualDisconnect) {
        set({ connectionStatus: "reconnecting" });
      }
    };

    socket.onclose = (): void => {
      if (epoch !== connectionEpoch) {
        return;
      }
      if (activeSocket === socket) {
        activeSocket = null;
      }
      if (manualDisconnect) {
        set({ connectionStatus: "offline" });
        return;
      }
      set({ connectionStatus: "reconnecting" });
      const delayMs = computeBackoffMs(reconnectAttempt);
      reconnectAttempt += 1;
      clearReconnectTimer();
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        if (!manualDisconnect && epoch === connectionEpoch) {
          connectSocket(get().scenarioId, epoch);
        }
      }, delayMs);
    };
  };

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
      connectionEpoch += 1;
      const epoch = connectionEpoch;
      manualDisconnect = false;
      reconnectAttempt = 0;
      closeActiveSocket();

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

        if (epoch !== connectionEpoch) {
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
        if (epoch !== connectionEpoch) {
          return;
        }
        set({ errorBanner: formatError(error) });
      }

      if (epoch === connectionEpoch && !manualDisconnect) {
        connectSocket(targetScenario, epoch);
      }
    },

    disconnect: (): void => {
      manualDisconnect = true;
      connectionEpoch += 1;
      reconnectAttempt = 0;
      closeActiveSocket();
      set({ connectionStatus: "offline" });
    },

    switchScenario: async (nextScenario: ScenarioId): Promise<void> => {
      connectionEpoch += 1;
      manualDisconnect = false;
      reconnectAttempt = 0;
      closeActiveSocket();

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
