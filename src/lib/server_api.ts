import type {
  CatalogContract,
  ScenarioId,
  SkuInventoryState,
} from "../services/api_client";
import { SITE_HOSTNAME } from "../seo_routes";
import { WORKSPACE_HEADER_NAME } from "./workspace_session";

export function resolvePublicOrigin(): string {
  const configured = process.env.GOODSTOCK_PUBLIC_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }
  return SITE_HOSTNAME;
}

export function resolveInternalApiOrigin(): string {
  const configured = process.env.GOODSTOCK_INTERNAL_API_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }
  return "http://127.0.0.1:7860";
}

export async function fetchCatalogServer(
  workspaceId?: string,
): Promise<CatalogContract | null> {
  try {
    const headers: Record<string, string> = {};
    if (workspaceId && workspaceId.trim().length > 0) {
      headers[WORKSPACE_HEADER_NAME] = workspaceId.trim();
    }
    const response = await fetch(`${resolveInternalApiOrigin()}/api/catalog`, {
      cache: "no-store",
      headers,
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as CatalogContract;
  } catch {
    return null;
  }
}

export async function fetchInventoryServer(
  scenarioId: ScenarioId = "sim_lider",
  workspaceId?: string,
): Promise<SkuInventoryState[]> {
  try {
    const headers: Record<string, string> = {};
    if (workspaceId && workspaceId.trim().length > 0) {
      headers[WORKSPACE_HEADER_NAME] = workspaceId.trim();
    }
    const response = await fetch(
      `${resolveInternalApiOrigin()}/api/inventory?scenario_id=${encodeURIComponent(scenarioId)}`,
      {
        cache: "no-store",
        headers,
        signal: AbortSignal.timeout(2500),
      },
    );
    if (!response.ok) {
      return [];
    }
    return (await response.json()) as SkuInventoryState[];
  } catch {
    return [];
  }
}
