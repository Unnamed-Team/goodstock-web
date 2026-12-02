import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOG } from '../fixtures/catalog';
import { INITIAL_STOCK } from '../fixtures/inventory';
import { LAYOUT } from './layout';
import { createEnvironment, type EnvironmentHandle } from './index';

const SKUS = CATALOG.map((p) => p.sku);

function drawnCounts(env: EnvironmentHandle): number[] {
  const probe = new THREE.Object3D();
  env.addToScene(probe)();
  const scene = probe.userData.scene as THREE.Object3D;
  const counts: number[] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) counts.push(o.count);
  });
  return counts;
}

function build(): EnvironmentHandle {
  return createEnvironment({ catalog: CATALOG, quantities: INITIAL_STOCK, storeName: 'Prueba' });
}

beforeEach(() => {
  const context = { fillRect: (): void => {}, fillText: (): void => {} };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) });
  const add = THREE.Scene.prototype.add;
  vi.spyOn(THREE.Scene.prototype, 'add').mockImplementation(function (this: THREE.Scene, ...objects) {
    for (const o of objects) o.userData.scene = this;
    return add.apply(this, objects);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('EnvironmentHandle', () => {
  it('dibuja las cantidades recibidas y las limita a 0–10', () => {
    const env = build();
    expect(drawnCounts(env)).toEqual([10, 10, 10]);
    env.setObservedCount(SKUS[0], 3);
    env.setObservedCount(SKUS[1], 99);
    env.setObservedCount(SKUS[2], -4);
    expect(drawnCounts(env)).toEqual([3, 10, 0]);
  });

  it('entrega anclas, zonas, colisiones, punto de inicio y piso coherentes', () => {
    const env = build();
    const zones = env.getInteractionZones();
    expect(Object.keys(env.getAnchors())).toEqual(SKUS);
    expect(zones.filter((z) => z.kind === 'bay').map((z) => z.sku)).toEqual(SKUS);
    expect(zones.filter((z) => z.kind === 'checkout')).toHaveLength(1);

    const spawn = env.getSpawnPoint();
    const { bounds } = env.getFloorPlane();
    expect(spawn.x).toBeGreaterThan(bounds.minX);
    expect(spawn.x).toBeLessThan(bounds.maxX);
    const blocked = env.getCollisionBoxes().some(
      (c) => spawn.x > c.minX && spawn.x < c.maxX && spawn.z > c.minZ && spawn.z < c.maxZ,
    );
    expect(blocked).toBe(false);
  });

  it('la etiqueta lleva el nombre y queda alineada en pantalla con el frente de su bahía', () => {
    const env = build();
    SKUS.forEach((sku) => env.setBayLabel(sku, '2 reservadas'));
    const probe = new THREE.Object3D();
    env.addToScene(probe)();
    const tags: THREE.Sprite[] = [];
    (probe.userData.scene as THREE.Object3D).traverse((o) => {
      if (o instanceof THREE.Sprite) tags.push(o);
    });
    expect(tags.map((t) => t.name)).toEqual(
      ['Leche · 2 reservadas', 'Pan · 2 reservadas', 'Bebida · 2 reservadas'],
    );
    const frontZ = LAYOUT.mainShelf.z + LAYOUT.mainShelf.depth / 2;
    SKUS.forEach((sku, i) => {
      const screenX = tags[i].position.x - tags[i].position.z;
      expect(screenX).toBeCloseTo(env.getAnchors()[sku].x - frontZ);
    });
  });

  it('cada etiqueta cae dentro de la zona de su bahía, la más cercana en el mundo', () => {
    const env = build();
    SKUS.forEach((sku) => env.setBayLabel(sku, '2 reservadas'));
    const probe = new THREE.Object3D();
    env.addToScene(probe)();
    const tags: THREE.Sprite[] = [];
    (probe.userData.scene as THREE.Object3D).traverse((o) => {
      if (o instanceof THREE.Sprite) tags.push(o);
    });
    const anchors = env.getAnchors();
    tags.forEach((tag, i) => {
      const { x, z } = tag.position;
      const inside = env.getInteractionZones().filter(
        ({ area }) => x > area.minX && x < area.maxX && z > area.minZ && z < area.maxZ,
      );
      expect(inside.map((zone) => (zone.kind === 'bay' ? zone.sku : zone.kind))).toEqual([SKUS[i]]);
      const nearest = [...SKUS].sort((a, b) => Math.abs(anchors[a].x - x) - Math.abs(anchors[b].x - x))[0];
      expect(nearest).toBe(SKUS[i]);
    });
  });

  it('la capa de depuración solo existe con debug', () => {
    const find = (debug: boolean): THREE.Object3D | undefined => {
      const env = createEnvironment({ catalog: CATALOG, quantities: INITIAL_STOCK, storeName: 'x', debug });
      const probe = new THREE.Object3D();
      env.addToScene(probe)();
      return (probe.userData.scene as THREE.Object3D).getObjectByName('debug');
    };
    expect(find(false)).toBeUndefined();
    expect(find(true)?.children).toHaveLength(2 * (SKUS.length + 1) + SKUS.length);
  });

  it('las cajas de colisión son copias', () => {
    const env = build();
    env.getCollisionBoxes()[0].minX = 999;
    expect(env.getCollisionBoxes()[0].minX).not.toBe(999);
  });

  it('acepta estados de bahía, ignora SKU desconocidos y se puede liberar dos veces', () => {
    const env = build();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    env.setBayStatus(SKUS[0], 'review');
    env.setBayStatus('NOPE', 'ok');
    env.setBayLabel(SKUS[0], '2 reservadas');
    env.setBayLabel(SKUS[0], null);
    env.setBayLabel(SKUS[1], '1 reservada');
    env.setBayLabel('NOPE', 'x');
    expect(warn).toHaveBeenCalledTimes(2);
    env.dispose();
    env.dispose();
    expect(() => env.mount({} as HTMLElement)).toThrow();
  });
});
