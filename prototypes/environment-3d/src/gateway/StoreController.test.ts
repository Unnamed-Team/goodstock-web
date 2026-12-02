import { describe, expect, it } from 'vitest';
import { INITIAL_STOCK } from '../fixtures/inventory';
import { MockGateway } from './MockGateway';
import { StoreController, type ViewModel } from './StoreController';

const SKU = 'SKU001';

type Setup = {
  controller: StoreController;
  drawn: Record<string, number>;
  toasts: string[];
  model: () => ViewModel;
};

function setup(): Setup {
  const drawn: Record<string, number> = {};
  const toasts: string[] = [];
  let model!: ViewModel;
  const gateway = new MockGateway({ initialStock: INITIAL_STOCK, latency: [5, 5] });
  const controller = new StoreController(
    gateway,
    {
      setObservedCount: (sku, n) => { drawn[sku] = n; },
      setCart: () => {},
      onPick: () => {},
      onReturn: () => {},
      onCheckout: () => {},
    },
    { render: (m) => { model = m; }, toast: (t) => toasts.push(t), receipt: () => {} },
  );
  return { controller, drawn, toasts, model: () => model };
}

describe('StoreController', () => {
  it('un doble envío sobre el mismo SKU solo retira una unidad', async () => {
    const { controller, drawn, model } = setup();
    await Promise.all([controller.pick(SKU), controller.pick(SKU)]);
    expect(drawn[SKU]).toBe(9);
    expect(model().cart).toEqual([{ sku: SKU, qty: 1 }]);
    expect(model().log).toHaveLength(1);
  });

  it('pagar vacía el carrito', async () => {
    const { controller, model } = setup();
    await controller.pick(SKU);
    await controller.checkout(model().cart);
    expect(model().cart).toEqual([]);
    expect(model().inventory[0]).toMatchObject({ registered: 9, observed: 9, pending: 0 });
  });

  it('un rechazo no toca el carrito y se informa', async () => {
    const { controller, toasts, model } = setup();
    await controller.reserve(SKU, 11);
    expect(toasts[0]).toBe('No hay disponibilidad suficiente');
    expect(model().lastReservation).toBeNull();
    expect(model().log[0].ok).toBe(false);
  });
});
