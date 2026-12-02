import { z } from "zod";
import {
  ABMetricsSchema,
  CheckoutResponseSchema,
  ProductSpecSchema,
  ReconciliationAlertSchema,
  RestockTaskSchema,
  ScenarioIdSchema,
  SkuInventoryStateSchema,
  StoreAnchorsContractSchema,
} from "../gen/contracts";
import type {
  ABMetrics,
  AcceptSubstituteRequest,
  AlertReviewRequest,
  CheckoutRequest,
  CheckoutResponse,
  ProductSpec,
  ReconciliationAlert,
  RestockCompleteRequest,
  RestockTask,
  ScenarioId,
  SkuInventoryState,
  StoreAnchorsContract,
  StoreEventPayload,
} from "../gen/contracts";

export const EventIngestResultSchema = z.strictObject({
  event_id: z.string(),
  deduplicated: z.boolean(),
  scenario_id: ScenarioIdSchema,
  seq: z.int(),
  state: SkuInventoryStateSchema,
  generated_alert: ReconciliationAlertSchema.nullable().default(null),
});
export type EventIngestResult = z.infer<typeof EventIngestResultSchema>;

export const ScenarioResetResultSchema = z.strictObject({
  scenario_id: ScenarioIdSchema,
  seq: z.int(),
  sku_count: z.int(),
});
export type ScenarioResetResult = z.infer<typeof ScenarioResetResultSchema>;

export const RushSimulationResultSchema = z.strictObject({
  scenario_id: ScenarioIdSchema,
  events_applied: z.int(),
  seq: z.int(),
  top_task_sku_id: z.string().nullable().default(null),
});
export type RushSimulationResult = z.infer<typeof RushSimulationResultSchema>;

export const AcceptSubstituteResultSchema = z.strictObject({
  order_id: z.string(),
  scenario_id: ScenarioIdSchema,
  substitute_sku_id: z.string(),
  reserved_qty: z.int(),
  saved_revenue_clp: z.int(),
  seq: z.int(),
});
export type AcceptSubstituteResult = z.infer<typeof AcceptSubstituteResultSchema>;

const ApiErrorBodySchema = z.object({
  message: z.string().optional(),
  detail: z.string().optional(),
  error_code: z.string().optional(),
});

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const raw: unknown = await response.json();
    const parsed = ApiErrorBodySchema.safeParse(raw);
    if (parsed.success) {
      if (parsed.data.message) {
        return parsed.data.message;
      }
      if (parsed.data.detail) {
        return parsed.data.detail;
      }
    }
  } catch {
    return `HTTP ${response.status} ${response.statusText}`;
  }
  return `HTTP ${response.status} ${response.statusText}`;
}

async function requestJson<T>(
  url: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }
  const raw: unknown = await response.json();
  return schema.parse(raw);
}

function buildPostInit(
  body: unknown,
  extraHeaders?: Record<string, string>,
): RequestInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extraHeaders,
  };
  return {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  };
}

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

export async function postCheckout(
  request: CheckoutRequest,
  idempotencyKey: string,
): Promise<CheckoutResponse> {
  return requestJson(
    "/api/orders/checkout",
    CheckoutResponseSchema,
    buildPostInit(request, { "Idempotency-Key": idempotencyKey }),
  );
}

export async function postAcceptSubstitute(
  request: AcceptSubstituteRequest,
): Promise<AcceptSubstituteResult> {
  return requestJson(
    "/api/orders/substitute",
    AcceptSubstituteResultSchema,
    buildPostInit(request),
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
