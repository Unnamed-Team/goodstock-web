import * as THREE from 'three';
import { LAYOUT, PALETTE } from '../layout';
import { aabb, box, sign, type AABB, type Built } from './primitives';

export function buildStorage(): Built {
  const object = new THREE.Group();
  const colliders: AABB[] = [];
  const { xMax, zMax, doorMin, doorMax, wallHeight: h } = LAYOUT.storage;
  const xMin = -LAYOUT.width / 2;
  const zMin = -LAYOUT.depth / 2;

  const wall = (x: number, z: number, w: number, d: number): void => {
    object.add(box(w, h, d, PALETTE.wall, x, h / 2, z));
    object.add(box(w, 0.08, d, PALETTE.accent, x, h + 0.04, z));
    colliders.push(aabb(x, z, w, d));
  };
  wall((xMin + doorMin) / 2, zMax, doorMin - xMin, 0.18);
  if (xMax > doorMax) wall((doorMax + xMax) / 2, zMax, xMax - doorMax, 0.18);
  wall(xMax, (zMin + zMax) / 2, 0.18, zMax - zMin);

  const stacks: [number, number, number][] = [
    [xMin + 0.7, zMin + 0.7, 3],
    [xMin + 1.6, zMin + 0.7, 2],
    [xMin + 2.5, zMin + 0.6, 3],
    [xMin + 3.7, zMin + 0.7, 1],
    [xMin + 0.7, zMin + 1.8, 2],
  ];
  for (const [x, z, n] of stacks) {
    for (let i = 0; i < n; i++) {
      const y = 0.35 + i * 0.7;
      object.add(box(0.75, 0.68, 0.75, PALETTE.cardboard, x, y, z));
      object.add(box(0.77, 0.7, 0.14, PALETTE.wood, x, y, z));
    }
    colliders.push(aabb(x, z, 0.77, 0.77));
  }

  const board = sign('Bodega', 1.6, 0.5, PALETTE.dark, '#FFFFFF');
  board.position.set((xMin + doorMin) / 2, 0.8, zMax + 0.1);
  object.add(board);

  return { object, colliders };
}
