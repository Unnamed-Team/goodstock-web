import { decode, encode } from "@msgpack/msgpack";
import type { ScenarioId, WsEnvelope, WsInboundTelemetry } from "./api_client";

const VALID_FRAME_TYPES = new Set<string>([
  "STATE_SNAPSHOT",
  "INVENTORY_UPDATED",
  "ALERT_UPDATED",
  "CATALOG_UPDATED",
  "SCENARIO_RESET",
  "EVENT_ACK",
]);

const VALID_SCENARIOS = new Set<string>(["sim_lider", "live_camera"]);

function isWsEnvelope(value: unknown): value is WsEnvelope {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.frame_type === "string" &&
    VALID_FRAME_TYPES.has(candidate.frame_type) &&
    typeof candidate.scenario_id === "string" &&
    VALID_SCENARIOS.has(candidate.scenario_id) &&
    typeof candidate.seq === "number" &&
    typeof candidate.sent_at_ms === "number" &&
    Array.isArray(candidate.inventory) &&
    Array.isArray(candidate.tasks) &&
    Array.isArray(candidate.alerts) &&
    typeof candidate.metrics === "object" &&
    candidate.metrics !== null
  );
}

export type WsConnectionState = "connecting" | "live" | "reconnecting" | "offline";

type WsClientHandlers = {
  getLastSeq: () => number;
  getScenarioId: () => ScenarioId;
  getWorkspaceId: () => string | null;
  onStatusChange: (status: WsConnectionState) => void;
  onEnvelope: (envelope: WsEnvelope) => void;
};

const BASE_BACKOFF_MS = 750;
const MAX_BACKOFF_MS = 5000;

function computeBackoffMs(attempt: number): number {
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, attempt));
}

function buildWsUrl(
  scenarioId: ScenarioId,
  lastSeq: number,
  workspaceId: string | null,
): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const query = new URLSearchParams({ last_seq: String(lastSeq) });
  if (workspaceId !== null && workspaceId.length > 0) {
    query.set("session_id", workspaceId);
  }
  return `${protocol}//${window.location.host}/ws/${encodeURIComponent(scenarioId)}?${query.toString()}`;
}

export class GoodStockWsClient {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private manualDisconnect = false;
  private epoch = 0;
  private readonly handlers: WsClientHandlers;

  constructor(handlers: WsClientHandlers) {
    this.handlers = handlers;
  }

  public advanceEpoch(): number {
    this.epoch += 1;
    this.manualDisconnect = false;
    this.reconnectAttempt = 0;
    this.closeActiveSocket();
    return this.epoch;
  }

  public getEpoch(): number {
    return this.epoch;
  }

  public isManualDisconnect(): boolean {
    return this.manualDisconnect;
  }

  public connect(scenarioId: ScenarioId, expectedEpoch: number): void {
    if (expectedEpoch !== this.epoch || this.manualDisconnect) {
      return;
    }

    this.closeActiveSocket();
    const url = buildWsUrl(
      scenarioId,
      this.handlers.getLastSeq(),
      this.handlers.getWorkspaceId(),
    );
    const socket = new WebSocket(url);
    socket.binaryType = "arraybuffer";
    this.socket = socket;

    socket.onopen = (): void => {
      if (expectedEpoch !== this.epoch) {
        socket.close(1000, "stale_connection");
        return;
      }
      this.reconnectAttempt = 0;
      this.handlers.onStatusChange("live");
    };

    socket.onmessage = (event: MessageEvent): void => {
      if (expectedEpoch !== this.epoch) {
        return;
      }
      if (!(event.data instanceof ArrayBuffer)) {
        return;
      }
      try {
        const decoded: unknown = decode(new Uint8Array(event.data));
        if (!isWsEnvelope(decoded)) {
          return;
        }
        this.handlers.onEnvelope(decoded);
      } catch {
        return;
      }
    };

    socket.onerror = (): void => {
      if (expectedEpoch !== this.epoch) {
        return;
      }
      if (!this.manualDisconnect) {
        this.handlers.onStatusChange("reconnecting");
      }
    };

    socket.onclose = (): void => {
      if (expectedEpoch !== this.epoch) {
        return;
      }
      if (this.socket === socket) {
        this.socket = null;
      }
      if (this.manualDisconnect) {
        this.handlers.onStatusChange("offline");
        return;
      }
      this.handlers.onStatusChange("reconnecting");
      const delayMs = computeBackoffMs(this.reconnectAttempt);
      this.reconnectAttempt += 1;
      this.clearReconnectTimer();
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        if (!this.manualDisconnect && expectedEpoch === this.epoch) {
          this.connect(this.handlers.getScenarioId(), expectedEpoch);
        }
      }, delayMs);
    };
  }

  public sendSnapshotRequest(scenarioId: ScenarioId, lastSeq: number): void {
    if (this.socket === null || this.socket.readyState !== WebSocket.OPEN) {
      return;
    }
    const payload: WsInboundTelemetry = {
      kind: "REQUEST_SNAPSHOT",
      scenario_id: scenarioId,
      last_seq: lastSeq,
    };
    this.socket.send(encode(payload));
  }

  public disconnect(): void {
    this.manualDisconnect = true;
    this.epoch += 1;
    this.reconnectAttempt = 0;
    this.closeActiveSocket();
    this.handlers.onStatusChange("offline");
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private closeActiveSocket(): void {
    this.clearReconnectTimer();
    if (this.socket !== null) {
      const target = this.socket;
      this.socket = null;
      target.onopen = null;
      target.onmessage = null;
      target.onerror = null;
      target.onclose = null;
      if (
        target.readyState === WebSocket.OPEN ||
        target.readyState === WebSocket.CONNECTING
      ) {
        target.close(1000, "client_disconnect");
      }
    }
  }
}
