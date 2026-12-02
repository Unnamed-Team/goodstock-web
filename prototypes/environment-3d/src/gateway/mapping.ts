import type { InventoryState, SimEvent, SimEventType } from './types';

const EVENT_NAMES: Record<SimEventType, string> = {
  PRODUCT_REMOVED: 'PRODUCT_REMOVED',
  PRODUCT_RETURNED: 'PRODUCT_RETURNED',
  SALE_CONFIRMED: 'SALE_CONFIRMED',
  ORDER_RESERVED: 'ORDER_RESERVED',
  ORDER_CANCELLED: 'ORDER_CANCELLED',
};

export type WireEvent = {
  event_id: string;
  scenario_id: string;
  event_type: string;
  source: string;
  sku?: string;
  quantity?: number;
  lines?: { sku: string; quantity: number }[];
  order_id?: string;
  occurred_at: string;
};

export type WireSku = {
  sku: string;
  registered_qty: number;
  observed_qty: number;
  pending_qty: number;
  reserved_qty: number;
  available_qty: number;
};

export function toWireEvent(e: SimEvent): WireEvent {
  return {
    event_id: e.eventId,
    scenario_id: e.scenarioId,
    event_type: EVENT_NAMES[e.type],
    source: e.source,
    sku: e.sku,
    quantity: e.quantity,
    lines: e.lines?.map(({ sku, qty }) => ({ sku, quantity: qty })),
    order_id: e.orderId,
    occurred_at: e.timestamp,
  };
}

export function fromWireInventory(rows: readonly WireSku[]): InventoryState {
  return rows.map((r) => ({
    sku: r.sku,
    registered: r.registered_qty,
    observed: r.observed_qty,
    pending: r.pending_qty,
    reserved: r.reserved_qty,
    available: r.available_qty,
  }));
}
