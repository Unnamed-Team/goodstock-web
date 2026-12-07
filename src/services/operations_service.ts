import type { ApiSchemas, CatalogContract } from "./api_client";
import { GoodStockApiError, apiClient, unwrapApiResult } from "./api_client";
import { WORKSPACE_HEADER_NAME, ensureWorkspaceId } from "../lib/workspace_session";

function isStoreAnchorsContract(value: unknown): value is ApiSchemas["StoreAnchorsContract"] {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.scene_id === "string" &&
    typeof candidate.spz_asset_url === "string" &&
    typeof candidate.backroom_origin === "object" &&
    candidate.backroom_origin !== null &&
    Array.isArray(candidate.cameras) &&
    Array.isArray(candidate.bays)
  );
}

export async function fetchApiHealth(): Promise<ApiSchemas["HealthResponse"]> {
  return unwrapApiResult(await apiClient.GET("/api/health"));
}

export async function getCatalog(): Promise<CatalogContract> {
  return unwrapApiResult(await apiClient.GET("/api/catalog"));
}

export async function fetchCatalogProducts(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["ProductSpec"][]> {
  return unwrapApiResult(
    await apiClient.GET("/api/products", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchInventory(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["SkuInventoryState"][]> {
  return unwrapApiResult(
    await apiClient.GET("/api/inventory", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchTasks(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["RestockTask"][]> {
  return unwrapApiResult(
    await apiClient.GET("/api/tasks", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchAlerts(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["ReconciliationAlert"][]> {
  return unwrapApiResult(
    await apiClient.GET("/api/alerts", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchActiveCarts(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["ActiveShopperCart"][]> {
  return unwrapApiResult(
    await apiClient.GET("/api/carts", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchMisplacedItems(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["MisplacedItem"][]> {
  return unwrapApiResult(
    await apiClient.GET("/api/misplaced", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchMetrics(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["ABMetrics"]> {
  return unwrapApiResult(
    await apiClient.GET("/api/metrics", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchStoreAnchors(): Promise<ApiSchemas["StoreAnchorsContract"]> {
  try {
    return unwrapApiResult(await apiClient.GET("/api/scene/anchors"));
  } catch {
    const response = await fetch("/scene/store_anchors.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    const raw: unknown = await response.json();
    if (!isStoreAnchorsContract(raw)) {
      throw new Error("Invalid fallback store_anchors.json contract");
    }
    return raw;
  }
}

export async function postStoreEvent(
  payload: ApiSchemas["StoreEventPayload"],
): Promise<ApiSchemas["EventIngestResponse"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/events", {
      body: payload,
    }),
  );
}

export async function postReviewAlert(
  alertId: string,
  request: ApiSchemas["AlertReviewRequest"],
): Promise<ApiSchemas["ReconciliationAlert"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/alerts/{alert_id}/review", {
      params: { path: { alert_id: alertId } },
      body: request,
    }),
  );
}

export async function postDispatchRestock(
  skuId: string,
  request: ApiSchemas["RestockDispatchRequest"],
): Promise<ApiSchemas["RestockDispatchResponse"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/tasks/{sku_id}/dispatch", {
      params: { path: { sku_id: skuId } },
      body: request,
    }),
  );
}

export async function postCancelRestockDispatch(
  skuId: string,
  request: ApiSchemas["RestockDispatchRequest"],
): Promise<ApiSchemas["RestockDispatchResponse"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/tasks/{sku_id}/cancel-dispatch", {
      params: { path: { sku_id: skuId } },
      body: request,
    }),
  );
}

export async function postResetScenario(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["ScenarioResetResponse"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/scenarios/{scenario_id}/reset", {
      params: { path: { scenario_id: scenarioId } },
    }),
  );
}

export async function postSimulateRush(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["RushSimulationResponse"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/scenarios/{scenario_id}/simulate-rush", {
      params: { path: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchMetricsHistory(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["MetricsHistoryPoint"][]> {
  return unwrapApiResult(
    await apiClient.GET("/api/metrics/history", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function fetchStoreSettings(
  scenarioId: ApiSchemas["ScenarioId"],
): Promise<ApiSchemas["StoreSettings"]> {
  return unwrapApiResult(
    await apiClient.GET("/api/settings", {
      params: { query: { scenario_id: scenarioId } },
    }),
  );
}

export async function updateStoreSettings(
  payload: ApiSchemas["UpdateStoreSettingsRequest"],
): Promise<ApiSchemas["StoreSettings"]> {
  return unwrapApiResult(
    await apiClient.PUT("/api/settings", {
      body: payload,
    }),
  );
}

export async function fetchOperatorSession(): Promise<ApiSchemas["OperatorSession"]> {
  return unwrapApiResult(await apiClient.GET("/api/session"));
}

export async function updateOperatorSession(
  payload: ApiSchemas["UpdateSessionRequest"],
): Promise<ApiSchemas["OperatorSession"]> {
  return unwrapApiResult(
    await apiClient.PUT("/api/session", {
      body: payload,
    }),
  );
}

export async function fetchMcpConfig(): Promise<ApiSchemas["McpConfigResponse"]> {
  return unwrapApiResult(await apiClient.GET("/api/mcp/config"));
}

export async function updateMcpConfig(
  payload: ApiSchemas["UpdateMcpConfigRequest"],
): Promise<ApiSchemas["McpConfigResponse"]> {
  return unwrapApiResult(
    await apiClient.PUT("/api/mcp/config", {
      body: payload,
    }),
  );
}

export async function rotateMcpToken(): Promise<ApiSchemas["McpTokenRotatedResponse"]> {
  return unwrapApiResult(await apiClient.POST("/api/mcp/token"));
}

export async function revokeMcpToken(): Promise<ApiSchemas["McpConfigResponse"]> {
  return unwrapApiResult(await apiClient.DELETE("/api/mcp/token"));
}

export async function postCreateProduct(
  payload: ApiSchemas["CreateProductRequest"],
): Promise<ApiSchemas["ProductMutationResponse"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/products", {
      body: payload,
    }),
  );
}

export async function putUpdateProduct(
  skuId: string,
  payload: ApiSchemas["UpdateProductRequest"],
): Promise<ApiSchemas["ProductMutationResponse"]> {
  return unwrapApiResult(
    await apiClient.PUT("/api/products/{sku_id}", {
      params: { path: { sku_id: skuId } },
      body: payload,
    }),
  );
}

export async function deleteProduct(
  skuId: string,
  scenarioId: ApiSchemas["ScenarioId"] = "sim_lider",
): Promise<ApiSchemas["ProductDeleteResponse"]> {
  return unwrapApiResult(
    await apiClient.DELETE("/api/products/{sku_id}", {
      params: {
        path: { sku_id: skuId },
        query: { scenario_id: scenarioId },
      },
    }),
  );
}

export async function uploadProductImage(
  file: File,
): Promise<ApiSchemas["ProductImageUploadResponse"]> {
  const workspaceId = await ensureWorkspaceId();
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/media/products", {
    method: "POST",
    headers: {
      [WORKSPACE_HEADER_NAME]: workspaceId,
    },
    body: formData,
  });

  if (!response.ok) {
    let errorCode = "HTTP_ERROR";
    let message = "No se pudo subir la imagen. Intenta con WebP, PNG o JPEG (máx. 2 MB).";
    try {
      const body: unknown = await response.json();
      if (
        typeof body === "object" &&
        body !== null &&
        "error_code" in body &&
        "message" in body &&
        typeof (body as { error_code: unknown }).error_code === "string" &&
        typeof (body as { message: unknown }).message === "string"
      ) {
        errorCode = (body as { error_code: string }).error_code;
        message = (body as { message: string }).message;
      }
    } catch {
      void 0;
    }
    throw new GoodStockApiError(response.status, errorCode, message);
  }

  return (await response.json()) as ApiSchemas["ProductImageUploadResponse"];
}
