import type {
  GatewayResult, InventoryGateway, InventoryState, SaleLine, SimEvent, SimEventType,
} from './types';

export type LogEntry = {
  time: string;
  type: SimEventType;
  sku: string;
  ok: boolean;
};

export type Reservation = {
  orderId: string;
  sku: string;
  qty: number;
};

export type ViewModel = {
  inventory: InventoryState;
  cart: SaleLine[];
  selected: string | null;
  log: LogEntry[];
  lastReservation: Reservation | null;
  latencyMs: number | null;
  isBusy(sku: string): boolean;
  anyBusy: boolean;
};

export type View = {
  render(model: ViewModel): void;
  toast(message: string): void;
  receipt(lines: SaleLine[]): void;
};

export type ScenePort = {
  setObservedCount(sku: string, n: number): void;
  setCart(lines: SaleLine[], selectedSku: string | null): void;
  onPick(cb: (sku: string) => void): void;
  onReturn(cb: (sku: string) => void): void;
  onCheckout(cb: (lines: SaleLine[]) => void): void;
};
type EventData = Pick<SimEvent, 'type' | 'sku' | 'quantity' | 'lines' | 'orderId'>;

export class StoreController {
  private inventory: InventoryState = [];
  private readonly cart = new Map<string, number>();
  private selected: string | null = null;
  private readonly reservations: Reservation[] = [];
  private log: LogEntry[] = [];
  private latencyMs: number | null = null;
  private readonly inFlight = new Set<string>();
  private resetting = false;

  constructor(
    private readonly gateway: InventoryGateway,
    private readonly scene: ScenePort,
    private readonly view: View,
    private readonly scenarioId = 'sim',
  ) {
    scene.onPick((sku) => void this.pick(sku));
    scene.onReturn((sku) => void this.returnUnit(sku));
    scene.onCheckout((lines) => void this.checkout(lines));
    gateway.subscribe((s) => this.applyInventory(s));
  }

  async start(): Promise<void> {
    this.render();
    try {
      this.applyInventory(await this.gateway.getInventory());
    } catch {
      this.view.toast('No se pudo leer el inventario');
    }
  }

  async pick(sku: string): Promise<void> {
    if (this.isBusy(sku)) return;
    await this.send([sku], { type: 'PRODUCT_REMOVED', sku, quantity: 1 }, () => {
      this.cart.set(sku, (this.cart.get(sku) ?? 0) + 1);
      this.selected = sku;
    });
  }

  async returnUnit(sku: string): Promise<void> {
    if (this.isBusy(sku) || !this.cart.has(sku)) return;
    await this.send([sku], { type: 'PRODUCT_RETURNED', sku, quantity: 1 }, () => {
      const left = this.cart.get(sku)! - 1;
      if (left > 0) this.cart.set(sku, left);
      else this.cart.delete(sku);
      if (!this.cart.has(sku)) this.selected = [...this.cart.keys()].at(-1) ?? null;
    });
  }

  async checkout(lines: SaleLine[]): Promise<void> {
    if (lines.length === 0) return this.view.toast('El carrito está vacío');
    if (this.anyBusy) return this.view.toast('Espera a que termine la solicitud anterior');
    const sold = lines.map((l) => ({ ...l }));
    await this.send(sold.map((l) => l.sku), { type: 'SALE_CONFIRMED', lines: sold }, () => {
      this.cart.clear();
      this.selected = null;
      this.view.receipt(sold);
    });
  }

  async reserve(sku: string, qty: number): Promise<void> {
    if (!Number.isInteger(qty) || qty < 1) return this.view.toast('Cantidad inválida');
    if (this.isBusy(sku)) return;
    const orderId = crypto.randomUUID();
    await this.send([sku], { type: 'ORDER_RESERVED', sku, quantity: qty, orderId }, () => {
      this.reservations.push({ orderId, sku, qty });
    });
  }

  async cancelLastReservation(): Promise<void> {
    const last = this.reservations.at(-1);
    if (!last || this.isBusy(last.sku)) return;
    await this.send([last.sku], { type: 'ORDER_CANCELLED', orderId: last.orderId }, () => {
      this.reservations.splice(this.reservations.indexOf(last), 1);
    });
  }

  async reset(): Promise<void> {
    if (this.anyBusy) return;
    this.resetting = true;
    this.render();
    try {
      await this.gateway.reset();
      this.applyInventory(await this.gateway.getInventory());
      this.cart.clear();
      this.selected = null;
      this.reservations.length = 0;
      this.log = [];
      this.latencyMs = null;
    } catch {
      this.view.toast('No se pudo reiniciar el escenario');
    } finally {
      this.resetting = false;
      this.render();
    }
  }

  selectCartLine(sku: string): void {
    if (!this.cart.has(sku)) return;
    this.selected = sku;
    this.render();
  }

  private get anyBusy(): boolean {
    return this.resetting || this.inFlight.size > 0;
  }

  private isBusy(sku: string): boolean {
    return this.resetting || this.inFlight.has(sku);
  }

  private async send(skus: string[], data: EventData, onAccepted: () => void): Promise<void> {
    const event: SimEvent = {
      ...data,
      eventId: crypto.randomUUID(),
      scenarioId: this.scenarioId,
      source: 'SIMULATOR',
      timestamp: new Date().toISOString(),
    };
    skus.forEach((s) => this.inFlight.add(s));
    this.render();

    const started = performance.now();
    let result: GatewayResult | null = null;
    try {
      result = await this.gateway.sendEvent(event);
    } catch {
      this.view.toast('Sin respuesta del gateway');
    }
    this.latencyMs = Math.round(performance.now() - started);
    this.log = [
      { time: event.timestamp, type: event.type, sku: skus.join(', '), ok: result?.ok ?? false },
      ...this.log,
    ].slice(0, 10);
    skus.forEach((s) => this.inFlight.delete(s));

    if (result) {
      this.applyInventory(result.state);
      if (result.ok) onAccepted();
      else this.view.toast(result.message);
    }
    this.render();
  }

  private applyInventory(state: InventoryState): void {
    this.inventory = state;
    for (const { sku, observed } of state) this.scene.setObservedCount(sku, observed);
    this.render();
  }

  private render(): void {
    const cart = [...this.cart].map(([sku, qty]) => ({ sku, qty }));
    this.scene.setCart(cart, this.selected);
    this.view.render({
      inventory: this.inventory,
      cart,
      selected: this.selected,
      log: this.log,
      lastReservation: this.reservations.at(-1) ?? null,
      latencyMs: this.latencyMs,
      isBusy: (sku) => this.isBusy(sku),
      anyBusy: this.anyBusy,
    });
  }
}
