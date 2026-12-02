export type SimEventType =
  | 'PRODUCT_REMOVED'
  | 'PRODUCT_RETURNED'
  | 'SALE_CONFIRMED'
  | 'ORDER_RESERVED'
  | 'ORDER_CANCELLED';

export type SaleLine = {
  sku: string;
  qty: number;
};

export type SimEvent = {
  eventId: string;
  scenarioId: string;
  type: SimEventType;
  source: 'SIMULATOR';
  sku?: string;
  quantity?: number;
  lines?: SaleLine[];
  orderId?: string;
  timestamp: string;
};

export type SkuInventory = {
  sku: string;
  registered: number;
  observed: number;
  pending: number;
  reserved: number;
  available: number;
};

export type InventoryState = SkuInventory[];

export type GatewayErrorCode =
  | 'OUT_OF_STOCK'
  | 'INSUFFICIENT_AVAILABLE'
  | 'NOTHING_PENDING'
  | 'ORDER_NOT_FOUND'
  | 'INVALID_EVENT';

export type GatewayResult =
  | { ok: true; eventId: string; state: InventoryState }
  | { ok: false; eventId: string; code: GatewayErrorCode; message: string; state: InventoryState };

export type InventoryGateway = {
  sendEvent(e: SimEvent): Promise<GatewayResult>;
  getInventory(): Promise<InventoryState>;
  subscribe(cb: (s: InventoryState) => void): () => void;
  reset(): Promise<void>;
};
