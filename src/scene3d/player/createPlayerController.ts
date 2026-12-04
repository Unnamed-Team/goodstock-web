import type { AABB, EnvironmentHandle, InteractionZone } from '../types';
import { Player } from './Player';
import { isMovementKey, resolveActionKey } from './keyAction';

export type PlayerInteractionCallbacks = {
  onZoneChange?: (zone: InteractionZone | null) => void;
  onPickup?: (sku: string) => void;
  onReturn?: (sku: string) => void;
  onRestock?: (sku: string) => void;
  onCheckout?: () => void;
};

export type PlayerControllerHandle = {
  setCarrying: (carrying: boolean) => void;
  dispose: () => void;
};

const PLAYER_RADIUS = 0.34;
const MOVE_SPEED = 4.2;

function collides(x: number, z: number, boxes: readonly AABB[]): boolean {
  return boxes.some(
    (b) =>
      x + PLAYER_RADIUS > b.minX &&
      x - PLAYER_RADIUS < b.maxX &&
      z + PLAYER_RADIUS > b.minZ &&
      z - PLAYER_RADIUS < b.maxZ,
  );
}

function inside(x: number, z: number, a: AABB): boolean {
  return x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ;
}

function zoneKey(zone: InteractionZone | null): string | null {
  if (zone === null) return null;
  return zone.kind === 'bay' ? `bay:${zone.sku}` : 'checkout';
}

export function createPlayerController(
  env: EnvironmentHandle,
  callbacks: PlayerInteractionCallbacks = {},
): PlayerControllerHandle {
  const player = new Player(env.getSpawnPoint());
  const removeFromScene = env.addToScene(player.group);
  const pressed = new Set<string>();
  let activeZone: InteractionZone | null = null;

  const updateActiveZone = (): void => {
    const { x, z } = player.position;
    const found = env.getInteractionZones().find((zone) => inside(x, z, zone.area)) ?? null;
    if (zoneKey(found) === zoneKey(activeZone)) return;
    activeZone = found;
    env.setHighlightedBay(found?.kind === 'bay' ? found.sku : null);
    callbacks.onZoneChange?.(found);
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    if (event.code === 'Space' && target?.closest('button, a')) {
      return;
    }
    if (isMovementKey(event.code)) {
      event.preventDefault();
      pressed.add(event.code);
      return;
    }
    if (event.repeat) return;
    const action = resolveActionKey(event.code);
    if (action === null || activeZone === null) return;
    event.preventDefault();

    if (activeZone.kind === 'checkout') {
      if (action === 'primary') callbacks.onCheckout?.();
      return;
    }
    if (action === 'primary') callbacks.onPickup?.(activeZone.sku);
    else if (action === 'return') callbacks.onReturn?.(activeZone.sku);
    else callbacks.onRestock?.(activeZone.sku);
  };

  const handleKeyUp = (event: KeyboardEvent): void => {
    pressed.delete(event.code);
  };
  const handleBlur = (): void => pressed.clear();

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);

  const removeFrame = env.onFrame((dt: number) => {
    let dx = 0;
    let dz = 0;
    if (pressed.has('KeyA') || pressed.has('ArrowLeft')) dx -= 1;
    if (pressed.has('KeyD') || pressed.has('ArrowRight')) dx += 1;
    if (pressed.has('KeyW') || pressed.has('ArrowUp')) dz -= 1;
    if (pressed.has('KeyS') || pressed.has('ArrowDown')) dz += 1;

    const moving = dx !== 0 || dz !== 0;
    if (moving) {
      const len = Math.hypot(dx, dz);
      const nx = dx / len;
      const nz = dz / len;
      const step = Math.min(dt, 0.05) * MOVE_SPEED;
      const { bounds } = env.getFloorPlane();
      const boxes = env.getCollisionBoxes();
      let x = player.position.x;
      let z = player.position.z;

      const cx = Math.max(bounds.minX + PLAYER_RADIUS, Math.min(bounds.maxX - PLAYER_RADIUS, x + nx * step));
      if (!collides(cx, z, boxes)) x = cx;
      const cz = Math.max(bounds.minZ + PLAYER_RADIUS, Math.min(bounds.maxZ - PLAYER_RADIUS, z + nz * step));
      if (!collides(x, cz, boxes)) z = cz;

      player.setPosition(x, z);
      player.setRotationY(Math.atan2(nx, nz));
      env.setCameraTarget({ x, y: 0, z });
    }
    player.updateWalkAnimation(dt, moving);
    updateActiveZone();
  });

  updateActiveZone();
  env.setCameraTarget({ x: player.position.x, y: 0, z: player.position.z });

  return {
    setCarrying: (carrying) => player.setCarrying(carrying),
    dispose: () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      removeFrame();
      env.setHighlightedBay(null);
      env.setCameraTarget(null);
      removeFromScene();
    },
  };
}
