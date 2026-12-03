import { z } from "zod";
import {
  ReconciliationAlertSchema,
  ScenarioIdSchema,
  SkuInventoryStateSchema,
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

export async function requestJson<T>(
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

export function buildPostInit(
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
