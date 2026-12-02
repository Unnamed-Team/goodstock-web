import GUI from 'lil-gui';
import { createEnvironment, MAX_UNITS, type BayStatus, type EnvironmentHandle, type Quantities } from './environment';
import { CATALOG, STORE_NAME } from './fixtures/catalog';
import { INITIAL_STOCK } from './fixtures/inventory';
import { MockGateway } from './gateway/MockGateway';
import { scenarioFromSearch } from './gateway/scenario';
import { StoreController } from './gateway/StoreController';
import type { InventoryGateway, SkuInventory } from './gateway/types';
import { Hud } from './hud/Hud';
import { createPlayerController } from './player/createPlayerController';

const LOW_STOCK = 3;

function reservedLabel(reserved: number): string | null {
  if (reserved <= 0) return null;
  return reserved === 1 ? '1 reservada' : `${reserved} reservadas`;
}

function bayStatus({ observed, available }: SkuInventory): BayStatus {
  if (available < 0) return 'review';
  if (observed === 0) return 'empty';
  return observed <= LOW_STOCK ? 'low' : 'ok';
}

async function readQuantities(gateway: InventoryGateway): Promise<Quantities> {
  try {
    const state = await gateway.getInventory();
    return Object.fromEntries(state.map((s) => [s.sku, s.observed]));
  } catch {
    return {};
  }
}

function addDebugPanel(environment: EnvironmentHandle): void {
  const gui = new GUI({ title: 'Prueba visual (no cambia el inventario)' });
  gui.domElement.style.right = 'auto';
  gui.domElement.style.left = '12px';
  const counts: Record<string, number> = {};
  for (const { sku, nombre } of CATALOG) {
    counts[sku] = MAX_UNITS;
    gui.add(counts, sku, 0, MAX_UNITS, 1).name(nombre).onChange((n: number) => environment.setObservedCount(sku, n));
  }
}

async function start(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const app = document.querySelector<HTMLElement>('#app');
  if (!app) throw new Error('Falta el contenedor #app');

  const gateway: InventoryGateway = new MockGateway({ initialStock: INITIAL_STOCK });
  const environment = createEnvironment({
    catalog: CATALOG,
    quantities: await readQuantities(gateway),
    storeName: STORE_NAME,
    lowFx: params.get('lowfx') === '1',
    debug: params.get('debug') === '1',
  });
  environment.mount(app);

  const player = createPlayerController({
    environment,
    names: Object.fromEntries(CATALOG.map((p) => [p.sku, p.nombre])),
    container: app,
  });

  const hud = new Hud(app, CATALOG);
  const controller = new StoreController(
    gateway,
    {
      setObservedCount: (sku, n) => environment.setObservedCount(sku, n),
      setCart: player.setCart,
      onPick: player.onPick,
      onReturn: player.onReturn,
      onCheckout: player.onCheckout,
    },
    {
      render: (model) => {
        model.inventory.forEach((s) => {
          environment.setBayStatus(s.sku, bayStatus(s));
          environment.setBayLabel(s.sku, reservedLabel(s.reserved));
        });
        hud.render(model);
      },
      toast: (message) => hud.toast(message),
      receipt: (lines) => hud.receipt(lines),
    },
    scenarioFromSearch(location.search),
  );
  hud.bind({
    selectCartLine: (sku) => controller.selectCartLine(sku),
    reserve: (sku, qty) => void controller.reserve(sku, qty),
    cancelLastReservation: () => void controller.cancelLastReservation(),
    reset: () => void controller.reset(),
  });
  hud.onModalChange = (open) => player.setInputEnabled(!open);

  new ResizeObserver(() => {
    const { right, bottom } = hud.insets(app.clientWidth);
    environment.setViewInsets(right, bottom);
  }).observe(hud.root);

  if (params.get('debug') === '1') addDebugPanel(environment);
  await controller.start();
}

void start();
