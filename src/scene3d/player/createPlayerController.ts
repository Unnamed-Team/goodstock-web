import { Vector3 } from 'three';
import type { AABB, EnvironmentHandle, InteractionZone } from '../types';
import { Player } from './Player';
import { isMovementKey, isPrimaryActionKey } from './keyAction';

export type MovementDirection = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

export type PlayerInteractionCallbacks = {
  onZoneChange?: (zone: InteractionZone | null) => void;
  onPickup?: (sku: string) => void;
  onCheckout?: () => void;
};

export type PlayerControllerHandle = {
  setCarrying: (carrying: boolean) => void;
  beginMovement: (pointerId: number, direction: MovementDirection) => void;
  endMovement: (pointerId: number) => void;
  step: (direction: MovementDirection) => void;
  dispose: () => void;
};

const PLAYER_RADIUS = 0.34;
const MOVE_SPEED = 4.2;
const STEP_DISTANCE = 0.25;

const MOVEMENT_KEYS = {
  ArrowUp: 'KeyW',
  ArrowDown: 'KeyS',
  ArrowLeft: 'KeyA',
  ArrowRight: 'KeyD',
} as const;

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
  const heldPointers = new Map<number, MovementDirection>();
  const zones = env.getInteractionZones();
  const { bounds } = env.getFloorPlane();
  const boxes = env.getCollisionBoxes();
  const screenUp = env.getCamera().getWorldDirection(new Vector3()).setY(0).normalize();
  let activeZone: InteractionZone | null = null;

  const updateActiveZone = (): void => {
    const { x, z } = player.position;
    const found = zones.find((zone) => inside(x, z, zone.area)) ?? null;
    if (zoneKey(found) === zoneKey(activeZone)) return;
    activeZone = found;
    env.setHighlightedBay(found?.kind === 'bay' ? found.sku : null);
    callbacks.onZoneChange?.(found);
  };

  const move = (horizontal: number, vertical: number, distance: number): boolean => {
    const length = Math.hypot(horizontal, vertical);
    if (length === 0) return false;

    const dx = (-screenUp.z * horizontal + screenUp.x * vertical) / length;
    const dz = (screenUp.x * horizontal + screenUp.z * vertical) / length;
    const { x, z } = player.position;
    const cx = Math.max(bounds.minX + PLAYER_RADIUS, Math.min(bounds.maxX - PLAYER_RADIUS, x + dx * distance));
    const cz = Math.max(bounds.minZ + PLAYER_RADIUS, Math.min(bounds.maxZ - PLAYER_RADIUS, z + dz * distance));
    const nextX = collides(cx, z, boxes) ? x : cx;
    const nextZ = collides(nextX, cz, boxes) ? z : cz;
    player.setPosition(nextX, nextZ);
    player.setRotationY(Math.atan2(dx, dz));
    return x !== nextX || z !== nextZ;
  };

  const step = (direction: MovementDirection): void => {
    const horizontal = Number(direction === 'ArrowRight') - Number(direction === 'ArrowLeft');
    const vertical = Number(direction === 'ArrowUp') - Number(direction === 'ArrowDown');
    move(horizontal, vertical, STEP_DISTANCE);
    updateActiveZone();
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    if (event.code === 'Space' && target?.closest('button, a, summary')) {
      return;
    }
    if (isMovementKey(event.code)) {
      event.preventDefault();
      pressed.add(event.code);
      return;
    }
    if (event.repeat || !isPrimaryActionKey(event.code) || activeZone === null) return;
    event.preventDefault();

    if (activeZone.kind === 'checkout') {
      callbacks.onCheckout?.();
      return;
    }
    callbacks.onPickup?.(activeZone.sku);
  };

  const handleKeyUp = (event: KeyboardEvent): void => {
    pressed.delete(event.code);
  };
  const handleBlur = (): void => {
    pressed.clear();
    heldPointers.clear();
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);

  const held = (direction: MovementDirection): number => Number(
    pressed.has(direction) || pressed.has(MOVEMENT_KEYS[direction]) || Array.from(heldPointers.values()).includes(direction),
  );

  const removeFrame = env.onFrame((dt: number) => {
    const horizontal = held('ArrowRight') - held('ArrowLeft');
    const vertical = held('ArrowUp') - held('ArrowDown');
    const moving = move(horizontal, vertical, dt * MOVE_SPEED);
    player.updateWalkAnimation(dt, moving);
    updateActiveZone();
  });

  updateActiveZone();

  return {
    setCarrying: (carrying) => player.setCarrying(carrying),
    beginMovement: (pointerId, direction) => {
      heldPointers.set(pointerId, direction);
      step(direction);
    },
    endMovement: (pointerId) => { heldPointers.delete(pointerId); },
    step,
    dispose: () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      removeFrame();
      env.setHighlightedBay(null);
      removeFromScene();
      player.dispose();
    },
  };
}
