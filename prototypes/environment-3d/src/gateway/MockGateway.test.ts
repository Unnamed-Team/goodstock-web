import { beforeEach, describe, expect, it } from 'vitest';
import { INITIAL_STOCK } from '../fixtures/inventory';
import { toWireEvent } from './mapping';
import { MockGateway } from './MockGateway';
import type { SimEvent, SkuInventory } from './types';

const SKU = 'SKU001';
let gateway: MockGateway;
let next = 0;

const event = (type: SimEvent['type'], extra: Partial<SimEvent> = {}): SimEvent => ({
  eventId: `e${++next}`, scenarioId: 'test', source: 'SIMULATOR', timestamp: new Date().toISOString(), type, ...extra,
});
const remove = (): SimEvent => event('PRODUCT_REMOVED', { sku: SKU, quantity: 1 });
const reserve = (quantity: number, orderId = 'o1'): SimEvent => event('ORDER_RESERVED', { sku: SKU, quantity, orderId });
const sale = (qty: number): SimEvent => event('SALE_CONFIRMED', { lines: [{ sku: SKU, qty }] });
const stock = async (): Promise<SkuInventory> => (await gateway.getInventory()).find((s) => s.sku === SKU)!;

beforeEach(() => {
  gateway = new MockGateway({ initialStock: INITIAL_STOCK, latency: [0, 0] });
});

describe('MockGateway desde 10 unidades', () => {
  it('a) retirar 1 y pagar', async () => {
    await gateway.sendEvent(remove());
    expect(await stock()).toMatchObject({ observed: 9, available: 9, pending: 1, registered: 10 });
    await gateway.sendEvent(sale(1));
    expect(await stock()).toMatchObject({ observed: 9, available: 9, pending: 0, registered: 9 });
  });

  it('b) retirar 1 y devolver, sin venta', async () => {
    await gateway.sendEvent(remove());
    await gateway.sendEvent(event('PRODUCT_RETURNED', { sku: SKU, quantity: 1 }));
    expect(await stock()).toMatchObject({ observed: 10, available: 10, pending: 0, registered: 10 });
  });

  it('c) reservar 2 y cancelar', async () => {
    await gateway.sendEvent(reserve(2));
    expect(await stock()).toMatchObject({ observed: 10, reserved: 2, available: 8 });
    await gateway.sendEvent(event('ORDER_CANCELLED', { orderId: 'o1' }));
    expect(await stock()).toMatchObject({ reserved: 0, available: 10 });
  });

  it('d) un eventId repetido no altera nada, ni en paralelo', async () => {
    const e = remove();
    const [first, second] = await Promise.all([gateway.sendEvent(e), gateway.sendEvent(e)]);
    expect(first.ok && second.ok).toBe(true);
    expect(await stock()).toMatchObject({ observed: 9, pending: 1 });
  });

  it('rechaza retirar sin stock', async () => {
    for (let i = 0; i < 10; i++) await gateway.sendEvent(remove());
    expect(await gateway.sendEvent(remove())).toMatchObject({ ok: false, code: 'OUT_OF_STOCK' });
    expect(await stock()).toMatchObject({ observed: 0, pending: 10 });
  });

  it('rechaza reservar más de lo disponible', async () => {
    await gateway.sendEvent(reserve(8));
    expect(await gateway.sendEvent(reserve(3, 'o2'))).toMatchObject({ ok: false, code: 'INSUFFICIENT_AVAILABLE' });
    expect(await stock()).toMatchObject({ reserved: 8, available: 2 });
  });

  it('rechaza devolver o vender lo que no se retiró', async () => {
    const back = await gateway.sendEvent(event('PRODUCT_RETURNED', { sku: SKU, quantity: 1 }));
    expect(back).toMatchObject({ ok: false, code: 'NOTHING_PENDING' });
    expect(await gateway.sendEvent(sale(1))).toMatchObject({ ok: false, code: 'NOTHING_PENDING' });
    expect(await stock()).toMatchObject({ registered: 10, observed: 10, pending: 0 });
  });

  it('reset restaura y avisa a los suscriptores', async () => {
    const seen: number[] = [];
    gateway.subscribe((s) => seen.push(s[0].observed));
    await gateway.sendEvent(remove());
    await gateway.reset();
    expect(seen).toEqual([9, 10]);
  });
});

describe('mapping', () => {
  it('traduce un evento a nombres del backend', () => {
    expect(toWireEvent(sale(2))).toMatchObject({
      scenario_id: 'test', event_type: 'SALE_CONFIRMED', lines: [{ sku: SKU, quantity: 2 }],
    });
  });
});
