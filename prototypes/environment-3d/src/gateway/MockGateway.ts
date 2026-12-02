import type { GatewayErrorCode, GatewayResult, InventoryGateway, InventoryState, SimEvent } from './types';

type Stock = {
  registered: number;
  observed: number;
  pending: number;
  reserved: number;
};

type Options = {
  initialStock: Readonly<Record<string, number>>;
  latency?: [number, number];
};

type Rejection = { code: GatewayErrorCode; message: string };

const reject = (code: GatewayErrorCode, message: string): Rejection => ({ code, message });
const isQty = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0;

export class MockGateway implements InventoryGateway {
  private stock = new Map<string, Stock>();
  private orders = new Map<string, { sku: string; qty: number }>();
  private processed = new Map<string, Rejection | null>();
  private readonly subscribers = new Set<(s: InventoryState) => void>();

  constructor(private readonly options: Options) {
    this.restore();
  }

  async sendEvent(e: SimEvent): Promise<GatewayResult> {
    await this.delay();
    let outcome = this.processed.get(e.eventId);
    if (outcome === undefined) {
      outcome = this.apply(e);
      this.processed.set(e.eventId, outcome);
      if (!outcome) this.notify();
    }
    const state = this.snapshot();
    return outcome
      ? { ok: false, eventId: e.eventId, ...outcome, state }
      : { ok: true, eventId: e.eventId, state };
  }

  async getInventory(): Promise<InventoryState> {
    await this.delay();
    return this.snapshot();
  }

  subscribe(cb: (s: InventoryState) => void): () => void {
    this.subscribers.add(cb);
    return () => this.subscribers.delete(cb);
  }

  async reset(): Promise<void> {
    await this.delay();
    this.restore();
    this.notify();
  }

  private apply(e: SimEvent): Rejection | null {
    switch (e.type) {
      case 'PRODUCT_REMOVED':
      case 'PRODUCT_RETURNED': {
        const s = this.stock.get(e.sku ?? '');
        const qty = e.quantity ?? 1;
        if (!s || !isQty(qty)) return reject('INVALID_EVENT', 'SKU o cantidad inválidos');
        if (e.type === 'PRODUCT_REMOVED') {
          if (s.observed < qty) return reject('OUT_OF_STOCK', 'No quedan unidades en la góndola');
          s.observed -= qty;
          s.pending += qty;
        } else {
          if (s.pending < qty) return reject('NOTHING_PENDING', 'No hay unidades retiradas por devolver');
          s.observed += qty;
          s.pending -= qty;
        }
        return null;
      }
      case 'SALE_CONFIRMED': {
        const totals = new Map<string, number>();
        for (const { sku, qty } of e.lines ?? []) {
          if (!this.stock.has(sku) || !isQty(qty)) return reject('INVALID_EVENT', 'Línea de venta inválida');
          totals.set(sku, (totals.get(sku) ?? 0) + qty);
        }
        if (totals.size === 0) return reject('INVALID_EVENT', 'La venta no tiene líneas');
        for (const [sku, qty] of totals) {
          if (this.stock.get(sku)!.pending < qty) return reject('NOTHING_PENDING', `${sku}: la venta supera lo retirado`);
        }
        for (const [sku, qty] of totals) {
          const s = this.stock.get(sku)!;
          s.registered -= qty;
          s.pending -= qty;
        }
        return null;
      }
      case 'ORDER_RESERVED': {
        const s = this.stock.get(e.sku ?? '');
        const qty = e.quantity;
        if (!s || !isQty(qty) || !e.orderId || this.orders.has(e.orderId)) {
          return reject('INVALID_EVENT', 'Reserva inválida');
        }
        if (qty > s.observed - s.reserved) return reject('INSUFFICIENT_AVAILABLE', 'No hay disponibilidad suficiente');
        s.reserved += qty;
        this.orders.set(e.orderId, { sku: e.sku!, qty });
        return null;
      }
      case 'ORDER_CANCELLED': {
        const order = this.orders.get(e.orderId ?? '');
        if (!order) return reject('ORDER_NOT_FOUND', 'El pedido no existe o ya fue cancelado');
        this.stock.get(order.sku)!.reserved -= order.qty;
        this.orders.delete(e.orderId!);
        return null;
      }
      default:
        return reject('INVALID_EVENT', 'Tipo de evento desconocido');
    }
  }

  private restore(): void {
    this.stock = new Map(
      Object.entries(this.options.initialStock).map(
        ([sku, units]) => [sku, { registered: units, observed: units, pending: 0, reserved: 0 }],
      ),
    );
    this.orders.clear();
    this.processed.clear();
  }

  private snapshot(): InventoryState {
    return [...this.stock].map(([sku, s]) => ({ sku, ...s, available: s.observed - s.reserved }));
  }

  private notify(): void {
    for (const cb of this.subscribers) cb(this.snapshot());
  }

  private delay(): Promise<void> {
    const [min, max] = this.options.latency ?? [50, 150];
    return new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));
  }
}
