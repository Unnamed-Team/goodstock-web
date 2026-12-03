import * as THREE from 'three';
import { LAYOUT, PALETTE } from '../layout';
import { aabb, box, sign, type AABB, type Built } from './primitives';

const WALL_THICKNESS = 0.2;

export function buildRoom(storeName: string): Built {
  const object = new THREE.Group();
  const colliders: AABB[] = [];
  const { width: W, depth: D, wallHeight: H, lowWallHeight: L, entrance } = LAYOUT;
  const T = WALL_THICKNESS;

  object.add(box(W + 2 * T, 0.5, D + 2 * T, PALETTE.dark, 0, -0.35, 0));
  object.add(box(W, 0.1, D, PALETTE.floor, 0, -0.05, 0));

  const wall = (x: number, z: number, w: number, d: number, h: number): void => {
    object.add(box(w, h, d, PALETTE.wall, x, h / 2, z));
    object.add(box(w, 0.08, d, PALETTE.accent, x, h + 0.04, z));
    colliders.push(aabb(x, z, w, d));
  };

  wall(0, -D / 2 - T / 2, W + 2 * T, T, H);
  wall(-W / 2 - T / 2, 0, T, D, H);
  wall(0, D / 2 + T / 2, W + 2 * T, T, L);
  const right = W / 2 + T / 2;
  const segment = (zMin: number, zMax: number): void => wall(right, (zMin + zMax) / 2, T, zMax - zMin, L);
  segment(-D / 2, entrance.zMin);
  segment(entrance.zMax, D / 2);
  const mid = (entrance.zMin + entrance.zMax) / 2;
  const gap = entrance.zMax - entrance.zMin;
  colliders.push(aabb(right, mid, T, gap));

  object.add(box(1.1, 0.02, gap - 0.3, PALETTE.accent, W / 2 - 0.6, 0.01, mid));
  for (const z of [entrance.zMin, entrance.zMax]) {
    object.add(box(0.2, 1, 0.2, PALETTE.dark, right, 0.5, z));
  }

  const outerFace = W / 2 + T;
  const signZ = entrance.zMin - 1.9;
  object.add(box(0.06, 0.72, 3.5, PALETTE.accent, outerFace + 0.03, -0.1, signZ));
  const board = sign(storeName, 3.3, 0.6, PALETTE.accent, PALETTE.dark);
  board.position.set(outerFace + 0.07, -0.1, signZ);
  board.rotation.y = Math.PI / 2;
  object.add(board);

  return { object, colliders };
}
