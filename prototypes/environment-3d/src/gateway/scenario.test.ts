import { describe, expect, it } from 'vitest';
import { INITIAL_STOCK } from '../fixtures/inventory';
import { toWireEvent } from './mapping';
import { MockGateway } from './MockGateway';
import { scenarioFromSearch } from './scenario';
import { StoreController } from './StoreController';
import type { SimEvent } from './types';

async function sentScenarioIds(search: string): Promise<string[]> {
  const sent: SimEvent[] = [];
  const gateway = new MockGateway({ initialStock: INITIAL_STOCK, latency: [0, 0] });
  const send = gateway.sendEvent.bind(gateway);
  gateway.sendEvent = (e) => {
    sent.push(e);
    return send(e);
  };
  const controller = new StoreController(
    gateway,
    { setObservedCount: () => {}, setCart: () => {}, onPick: () => {}, onReturn: () => {}, onCheckout: () => {} },
    { render: () => {}, toast: () => {}, receipt: () => {} },
    scenarioFromSearch(search),
  );
  await controller.pick('SKU001');
  await controller.reserve('SKU003', 1);
  await controller.cancelLastReservation();
  return sent.map((e) => toWireEvent(e).scenario_id);
}

describe('escenario desde la URL', () => {
  it('?scenario= llega como scenario_id en todos los eventos', async () => {
    expect(await sentScenarioIds('?lowfx=1&scenario=demo')).toEqual(['demo', 'demo', 'demo']);
  });

  it('sin parámetro usa "sim"', async () => {
    expect(await sentScenarioIds('')).toEqual(['sim', 'sim', 'sim']);
  });
});
