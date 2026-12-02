import * as THREE from 'three';
import type { AABB, EnvironmentHandle, InteractionZone } from '../environment';
import { keyAction } from './keyAction';
import { Player } from './Player';

export type CartLine = { sku: string; qty: number };

export type PlayerController = {
  setCart(lines: CartLine[], selectedSku: string | null): void;
  setInputEnabled(enabled: boolean): void;
  onPick(cb: (sku: string) => void): void;
  onReturn(cb: (sku: string) => void): void;
  onCheckout(cb: (lines: CartLine[]) => void): void;
};

type PlayerControllerOptions = {
  environment: EnvironmentHandle;
  names: Readonly<Record<string, string>>;
  container: HTMLElement;
};

type BayZone = Extract<InteractionZone, { kind: 'bay' }>;

const contains = (area: AABB, x: number, z: number): boolean =>
  x >= area.minX && x <= area.maxX && z >= area.minZ && z <= area.maxZ;

export function createPlayerController({ environment, names, container }: PlayerControllerOptions): PlayerController {
  const spawn = environment.getSpawnPoint();
  const player = new Player(spawn, environment.getCollisionBoxes());
  const zones = environment.getInteractionZones();
  const bays = zones.filter((z): z is BayZone => z.kind === 'bay');
  const checkout = zones.find((z) => z.kind === 'checkout');
  const anchors = environment.getAnchors();
  const toVector = ({ x, y, z }: { x: number; y: number; z: number }): THREE.Vector3 => new THREE.Vector3(x, y, z);
  const floor = environment.getFloorPlane();
  const camera = environment.getCamera();
  const label = document.createElement('div');
  label.className = 'slot-label';
  label.hidden = true;
  container.append(label);

  const pickListeners: ((sku: string) => void)[] = [];
  const returnListeners: ((sku: string) => void)[] = [];
  const checkoutListeners: ((lines: CartLine[]) => void)[] = [];
  let cart: CartLine[] = [];
  let selected: string | null = null;
  let activeSku: string | null = null;
  let inputEnabled = true;

  const inCheckout = (): boolean =>
    !!checkout && contains(checkout.area, player.position.x, player.position.z);

  const nearestBay = (): string | null => {
    const { x, z } = player.position;
    const distance = (bay: BayZone): number => Math.abs(anchors[bay.sku].x - x);
    const inside = bays.filter((b) => contains(b.area, x, z)).sort((a, b) => distance(a) - distance(b));
    return inside[0]?.sku ?? null;
  };

  const showLabel = (title: string, hint: string, anchor: THREE.Vector3): void => {
    const canvas = environment.getDomElement();
    if (!canvas) return;
    label.hidden = false;
    const key = `${title}|${hint}`;
    if (label.dataset.key !== key) {
      label.dataset.key = key;
      const strong = document.createElement('b');
      strong.textContent = hint;
      label.replaceChildren(title, strong);
    }
    const v = anchor.project(camera);
    const x = ((v.x + 1) / 2) * canvas.clientWidth;
    const y = ((1 - v.y) / 2) * canvas.clientHeight;
    label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  };

  environment.addToScene(player.object);
  environment.onFrame((dt) => {
    player.update(dt);
    environment.setCameraTarget(player.position);
    activeSku = nearestBay();
    environment.setHighlightedBay(activeSku);
    if (activeSku) {
      const bay = bays.find((b) => b.sku === activeSku);
      const back = selected ? names[selected] : undefined;
      showLabel(
        names[activeSku],
        back ? `E: retirar · R: devolver ${back}` : 'E: retirar',
        toVector(bay?.labelAnchor ?? anchors[activeSku]),
      );
    } else if (checkout && inCheckout()) {
      showLabel('Caja', 'E: pagar', toVector(checkout.labelAnchor));
    } else {
      label.hidden = true;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    const action = keyAction(e, { inputEnabled, activeSku, selectedSku: selected, inCheckoutZone: inCheckout() });
    if (action?.type === 'pick') pickListeners.forEach((cb) => cb(action.sku));
    else if (action?.type === 'return') returnListeners.forEach((cb) => cb(action.sku));
    else if (action?.type === 'checkout') checkoutListeners.forEach((cb) => cb(cart.map((l) => ({ ...l }))));
  });

  environment.getDomElement()?.addEventListener('pointerdown', (e) => {
    const canvas = environment.getDomElement();
    if (e.button !== 0 || !canvas) return;
    (document.activeElement as HTMLElement | null)?.blur();
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    const hit = ray.ray.intersectPlane(floor.plane, new THREE.Vector3());
    if (hit && contains(floor.bounds, hit.x, hit.z)) player.moveTo(hit.x, hit.z);
  });

  return {
    setCart: (lines, selectedSku): void => {
      cart = lines.map((l) => ({ ...l }));
      selected = selectedSku;
    },
    setInputEnabled: (enabled): void => {
      inputEnabled = enabled;
      player.setEnabled(enabled);
    },
    onPick: (cb): void => { pickListeners.push(cb); },
    onReturn: (cb): void => { returnListeners.push(cb); },
    onCheckout: (cb): void => { checkoutListeners.push(cb); },
  };
}
