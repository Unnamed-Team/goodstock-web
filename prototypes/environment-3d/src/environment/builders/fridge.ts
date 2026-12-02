import * as THREE from 'three';
import { LAYOUT, PALETTE } from '../layout';
import { aabb, box, type Built } from './primitives';

const DRINKS = ['#8B8D8F', '#98A096', '#6E7377', '#BDB8AE'];

export function buildFridge(): Built {
  const object = new THREE.Group();
  const { x, z, width, height, depth } = LAYOUT.fridge;
  const front = z + depth / 2;

  object.add(box(width, height, 0.08, PALETTE.shelfBase, x, height / 2, z - depth / 2));
  object.add(box(width, 0.3, depth, PALETTE.dark, x, 0.15, z));
  object.add(box(width, 0.25, depth, PALETTE.wall, x, height - 0.125, z));
  for (const side of [-1, 0, 1]) {
    object.add(box(0.08, height, depth, PALETTE.shelfBase, x + (side * (width - 0.08)) / 2, height / 2, z));
  }
  [0.35, 0.9, 1.45].forEach((y, level) => {
    object.add(box(width - 0.1, 0.05, depth - 0.1, PALETTE.shelf, x, y, z));
    for (let i = 0; i < 10; i++) {
      const bx = x - width / 2 + 0.22 + i * ((width - 0.44) / 9);
      const drinkColor = DRINKS[(i + level) % DRINKS.length] ?? PALETTE.accent;
      object.add(box(0.12, 0.36, 0.12, drinkColor, bx, y + 0.205, front - 0.2));
    }
  });
  for (const side of [-1, 1]) {
    object.add(box(0.05, 0.7, 0.05, PALETTE.accent, x + side * 0.12, 1.05, front + 0.03));
  }

  return { object, colliders: [aabb(x, z, width, depth)] };
}
