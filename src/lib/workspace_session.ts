export const WORKSPACE_HEADER_NAME = "X-GoodStock-Session";
export const WORKSPACE_COOKIE_NAME = "gs_workspace_id";
export const WORKSPACE_STORAGE_KEY = "goodstock_workspace_id";

const WORKSPACE_ID_REGEX = /^[A-Za-z0-9_-]{8,64}$/;
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24;

let cachedWorkspaceId: string | null = null;
let pendingWorkspacePromise: Promise<string> | null = null;

function isValidWorkspaceId(value: string | null | undefined): value is string {
  return typeof value === "string" && WORKSPACE_ID_REGEX.test(value);
}

function readCookieWorkspaceId(): string | null {
  if (typeof document === "undefined") {
    return null;
  }
  const cookies = document.cookie.split(";");
  for (const part of cookies) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${WORKSPACE_COOKIE_NAME}=`)) {
      continue;
    }
    const rawValue = trimmed.slice(WORKSPACE_COOKIE_NAME.length + 1);
    try {
      const decoded = decodeURIComponent(rawValue);
      if (isValidWorkspaceId(decoded)) {
        return decoded;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function readStorageWorkspaceId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    return isValidWorkspaceId(raw) ? raw : null;
  } catch {
    return null;
  }
}

function readUrlOverrideWorkspaceId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const candidate = params.get("session")?.trim();
    return isValidWorkspaceId(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function persistWorkspaceId(workspaceId: string): void {
  if (!isValidWorkspaceId(workspaceId)) {
    return;
  }
  cachedWorkspaceId = workspaceId;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, workspaceId);
    } catch {
      void 0;
    }
  }
  if (typeof document !== "undefined") {
    const secureFlag =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${WORKSPACE_COOKIE_NAME}=${encodeURIComponent(
      workspaceId,
    )}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
  }
}

export function getStoredWorkspaceId(): string | null {
  const urlOverride = readUrlOverrideWorkspaceId();
  if (urlOverride !== null) {
    if (urlOverride !== cachedWorkspaceId) {
      persistWorkspaceId(urlOverride);
    }
    return urlOverride;
  }

  if (isValidWorkspaceId(cachedWorkspaceId)) {
    return cachedWorkspaceId;
  }

  const fromStorage = readStorageWorkspaceId();
  if (fromStorage !== null) {
    persistWorkspaceId(fromStorage);
    return fromStorage;
  }

  const fromCookie = readCookieWorkspaceId();
  if (fromCookie !== null) {
    persistWorkspaceId(fromCookie);
    return fromCookie;
  }

  return null;
}

function generateFallbackWorkspaceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ws_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  const randomPart = Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `ws_${randomPart.slice(0, 32)}`;
}

async function requestNewWorkspaceId(): Promise<string> {
  try {
    const response = await fetch("/api/workspaces", {
      method: "POST",
      headers: { Accept: "application/json" },
    });
    if (response.ok) {
      const payload: unknown = await response.json();
      if (
        typeof payload === "object" &&
        payload !== null &&
        "workspace_id" in payload &&
        isValidWorkspaceId((payload as { workspace_id?: string }).workspace_id)
      ) {
        const issuedId = (payload as { workspace_id: string }).workspace_id;
        persistWorkspaceId(issuedId);
        return issuedId;
      }
    }
  } catch {
    void 0;
  }
  const fallbackId = generateFallbackWorkspaceId();
  persistWorkspaceId(fallbackId);
  return fallbackId;
}

export async function ensureWorkspaceId(): Promise<string> {
  const existing = getStoredWorkspaceId();
  if (existing !== null) {
    return existing;
  }
  if (pendingWorkspacePromise !== null) {
    return pendingWorkspacePromise;
  }
  pendingWorkspacePromise = requestNewWorkspaceId().finally(() => {
    pendingWorkspacePromise = null;
  });
  return pendingWorkspacePromise;
}

export async function createFreshWorkspaceId(): Promise<string> {
  cachedWorkspaceId = null;
  const issued = await requestNewWorkspaceId();
  return issued;
}
