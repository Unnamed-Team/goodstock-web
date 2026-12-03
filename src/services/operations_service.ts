import { z } from "zod";
import {
  ABMetricsSchema,
  ProductSpecSchema,
  ReconciliationAlertSchema,
  RestockTaskSchema,
  SkuInventoryStateSchema,
  StoreAnchorsContractSchema,
} from "../gen/contracts";
import type {
  ABMetrics,
  AlertReviewRequest,
  ProductSpec,
  ReconciliationAlert,
  RestockCompleteRequest,
  RestockTask,
  ScenarioId,
  SkuInventoryState,
  StoreAnchorsContract,
  StoreEventPayload,
} from "../gen/contracts";
import {
  EventIngestResultSchema,
  RushSimulationResultSchema,
  ScenarioResetResultSchema,
  buildPostInit,
  requestJson,
} from "./http_client";
import type {
  EventIngestResult,
  RushSimulationResult,
  ScenarioResetResult,
} from "./http_client";

export async function fetchCatalogProducts(
  scenarioId: ScenarioId,
): Promise<ProductSpec[]> {
  return requestJson(
    `/api/products?scenario_id=${encodeURIComponent(scenarioId)}`,
    z.array(ProductSpecSchema),
  );
}

export async function fetchInventory(
  scenarioId: ScenarioId,
): Promise<SkuInventoryState[]> {
  return requestJson(
    `/api/inventory?scenario_id=${encodeURIComponent(scenarioId)}`,
    z.array(SkuInventoryStateSchema),
  );
}

export async function fetchTasks(
  scenarioId: ScenarioId,
): Promise<RestockTask[]> {
  return requestJson(
    `/api/tasks?scenario_id=${encodeURIComponent(scenarioId)}`,
    z.array(RestockTaskSchema),
  );
}

export async function fetchAlerts(
  scenarioId: ScenarioId,
): Promise<ReconciliationAlert[]> {
  return requestJson(
    `/api/alerts?scenario_id=${encodeURIComponent(scenarioId)}`,
    z.array(ReconciliationAlertSchema),
  );
}

export async function fetchMetrics(
  scenarioId: ScenarioId,
): Promise<ABMetrics> {
  return requestJson(
    `/api/metrics?scenario_id=${encodeURIComponent(scenarioId)}`,
    ABMetricsSchema,
  );
}

export async function fetchStoreAnchors(): Promise<StoreAnchorsContract> {
  try {
    return await requestJson("/api/scene/anchors", StoreAnchorsContractSchema);
  } catch {
    return requestJson("/scene/store_anchors.json", StoreAnchorsContractSchema);
  }
}

export async function postStoreEvent(
  payload: StoreEventPayload,
): Promise<EventIngestResult> {
  return requestJson(
    "/api/events",
    EventIngestResultSchema,
    buildPostInit(payload),
  );
}

export async function postReviewAlert(
  alertId: string,
  request: AlertReviewRequest,
): Promise<ReconciliationAlert> {
  return requestJson(
    `/api/alerts/${encodeURIComponent(alertId)}/review`,
    ReconciliationAlertSchema,
    buildPostInit(request),
  );
}

export async function postCompleteRestock(
  skuId: string,
  request: RestockCompleteRequest,
): Promise<EventIngestResult> {
  return requestJson(
    `/api/tasks/${encodeURIComponent(skuId)}/restock`,
    EventIngestResultSchema,
    buildPostInit(request),
  );
}

export async function postResetScenario(
  scenarioId: ScenarioId,
): Promise<ScenarioResetResult> {
  return requestJson(
    `/api/scenarios/${encodeURIComponent(scenarioId)}/reset`,
    ScenarioResetResultSchema,
    { method: "POST" },
  );
}

export async function postSimulateRush(
  scenarioId: ScenarioId,
): Promise<RushSimulationResult> {
  return requestJson(
    `/api/scenarios/${encodeURIComponent(scenarioId)}/simulate-rush`,
    RushSimulationResultSchema,
    { method: "POST" },
  );
}
