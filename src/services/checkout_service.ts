import type { ApiSchemas } from "./api_client";
import { apiClient, unwrapApiResult } from "./api_client";

export async function postCheckout(
  request: ApiSchemas["CheckoutRequest"],
  idempotencyKey: string,
): Promise<ApiSchemas["CheckoutResponse"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/orders/checkout", {
      params: { header: { "Idempotency-Key": idempotencyKey } },
      body: request,
    }),
  );
}

export async function postAcceptSubstitute(
  request: ApiSchemas["AcceptSubstituteRequest"],
): Promise<ApiSchemas["AcceptSubstituteResponse"]> {
  return unwrapApiResult(
    await apiClient.POST("/api/orders/substitute", {
      body: request,
    }),
  );
}
