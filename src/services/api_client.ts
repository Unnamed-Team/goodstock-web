import createClient, { type Middleware } from "openapi-fetch";
import type { components, paths } from "../gen/openapi";
import {
  WORKSPACE_HEADER_NAME,
  ensureWorkspaceId,
} from "../lib/workspace_session";

export type ApiSchemas = components["schemas"];
export type ApiError = ApiSchemas["ApiErrorResponse"];
export type ApiValidationError = ApiSchemas["HTTPValidationError"];

export type ABMetrics = ApiSchemas["ABMetrics"];
export type AcceptSubstituteResponse = ApiSchemas["AcceptSubstituteResponse"];
export type ActiveShopperCart = ApiSchemas["ActiveShopperCart"];
export type AlertKind = ApiSchemas["AlertKind"];
export type AlertReviewRequest = ApiSchemas["AlertReviewRequest"];
export type AlertStatus = ApiSchemas["AlertStatus"];
export type AssignmentStatus = ApiSchemas["AssignmentStatus"];
export type BayAnchor = ApiSchemas["BayAnchor"];
export type CameraAnchor = ApiSchemas["CameraAnchor"];
export type CartLineItem = ApiSchemas["CartLineItem"];
export type CatalogContract = ApiSchemas["CatalogContract"];
export type CausalLink = ApiSchemas["CausalLink"];
export type CheckoutLineResult = ApiSchemas["CheckoutLineResult"];
export type CheckoutRequest = ApiSchemas["CheckoutRequest"];
export type CheckoutResponse = ApiSchemas["CheckoutResponse"];
export type CreateProductRequest = ApiSchemas["CreateProductRequest"];
export type HealthResponse = ApiSchemas["HealthResponse"];
export type HumanResolutionAction = ApiSchemas["HumanResolutionAction"];
export type McpAccessLevel = ApiSchemas["McpAccessLevel"];
export type McpConfigResponse = ApiSchemas["McpConfigResponse"];
export type McpModuleId = ApiSchemas["McpModuleId"];
export type McpPermissions = ApiSchemas["McpPermissions"];
export type McpReadOnlyLevel = ApiSchemas["McpReadOnlyLevel"];
export type McpTokenRotatedResponse = ApiSchemas["McpTokenRotatedResponse"];
export type McpToolMode = ApiSchemas["McpToolMode"];
export type McpToolSummary = ApiSchemas["McpToolSummary"];
export type MetricsHistoryPoint = ApiSchemas["MetricsHistoryPoint"];
export type MisplacedItem = ApiSchemas["MisplacedItem"];
export type OperatorAccessState = ApiSchemas["OperatorAccessState"];
export type OperatorCapability = ApiSchemas["OperatorCapability"];
export type OperatorRole = ApiSchemas["OperatorRole"];
export type OperatorSession = ApiSchemas["OperatorSession"];
export type ProductDeleteResponse = ApiSchemas["ProductDeleteResponse"];
export type ProductImageUploadResponse = ApiSchemas["ProductImageUploadResponse"];
export type ProductMutationResponse = ApiSchemas["ProductMutationResponse"];
export type ProductSpec = ApiSchemas["ProductSpec"];
export type ReconciliationAlert = ApiSchemas["ReconciliationAlert"];
export type RescueOffer = ApiSchemas["RescueOffer"];
export type RestockDispatchRequest = ApiSchemas["RestockDispatchRequest"];
export type RestockDispatchResponse = ApiSchemas["RestockDispatchResponse"];
export type RestockTask = ApiSchemas["RestockTask"];
export type ScenarioId = ApiSchemas["ScenarioId"];
export type SkuInventoryState = ApiSchemas["SkuInventoryState"];
export type StoreAnchorsContract = ApiSchemas["StoreAnchorsContract"];
export type StoreEventPayload = ApiSchemas["StoreEventPayload"];
export type StoreSettings = ApiSchemas["StoreSettings"];
export type UpdateMcpConfigRequest = ApiSchemas["UpdateMcpConfigRequest"];
export type UpdateProductRequest = ApiSchemas["UpdateProductRequest"];
export type UpdateSessionRequest = ApiSchemas["UpdateSessionRequest"];
export type UpdateStoreSettingsRequest = ApiSchemas["UpdateStoreSettingsRequest"];
export type UrgencyLevel = ApiSchemas["UrgencyLevel"];
export type Vec3 = ApiSchemas["Vec3"];
export type WorkspaceSessionResponse = ApiSchemas["WorkspaceSessionResponse"];
export type WsEnvelope = ApiSchemas["WsEnvelope"];
export type WsInboundTelemetry = ApiSchemas["WsInboundTelemetry"];

export class GoodStockApiError extends Error {
  public readonly status: number;
  public readonly errorCode: string;
  public readonly details?: ApiError["details"];

  constructor(
    status: number,
    errorCode: string,
    message: string,
    details?: ApiError["details"],
  ) {
    super(message);
    this.name = "GoodStockApiError";
    this.status = status;
    this.errorCode = errorCode;
    this.details = details;
  }
}

export const apiClient = createClient<paths>({ baseUrl: "" });

const STATELESS_API_PATHS = new Set<string>([
  "/api/workspaces",
  "/api/health",
  "/api/scene/anchors",
]);

const workspaceSessionMiddleware: Middleware = {
  async onRequest({ request }) {
    if (typeof window === "undefined") {
      return request;
    }
    const pathname = new URL(request.url, window.location.origin).pathname;
    if (
      STATELESS_API_PATHS.has(pathname) ||
      request.headers.has(WORKSPACE_HEADER_NAME)
    ) {
      return request;
    }
    const workspaceId = await ensureWorkspaceId();
    request.headers.set(WORKSPACE_HEADER_NAME, workspaceId);
    return request;
  },
};

apiClient.use(workspaceSessionMiddleware);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseApiError(error: unknown, response: Response): GoodStockApiError {
  if (isRecord(error)) {
    if (typeof error.error_code === "string" && typeof error.message === "string") {
      const details = isRecord(error.details)
        ? (error.details as ApiError["details"])
        : undefined;
      return new GoodStockApiError(response.status, error.error_code, error.message, details);
    }
    if (Array.isArray(error.detail) && error.detail.length > 0) {
      const firstIssue = error.detail[0];
      if (isRecord(firstIssue) && typeof firstIssue.msg === "string") {
        return new GoodStockApiError(response.status, "VALIDATION_ERROR", firstIssue.msg);
      }
    }
  }
  return new GoodStockApiError(
    response.status,
    "HTTP_ERROR",
    "No se pudo completar la solicitud. Intenta nuevamente.",
  );
}

export function unwrapApiResult<T>(result: {
  data?: T;
  error?: unknown;
  response: Response;
}): T {
  if (result.data !== undefined) {
    return result.data;
  }
  throw parseApiError(result.error, result.response);
}
