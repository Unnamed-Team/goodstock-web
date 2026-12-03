import { CheckoutResponseSchema } from "../gen/contracts";
import type {
  AcceptSubstituteRequest,
  CheckoutRequest,
  CheckoutResponse,
} from "../gen/contracts";
import {
  AcceptSubstituteResultSchema,
  buildPostInit,
  requestJson,
} from "./http_client";
import type { AcceptSubstituteResult } from "./http_client";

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
