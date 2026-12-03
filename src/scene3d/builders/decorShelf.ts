import * as THREE from 'three';
import { LAYOUT, PALETTE } from '../layout';
import { aabb, box, type AABB, type Built } from './primitives';

const FILL = ['#8B8D8F', '#A8A49C', '#6E7377', '#BDB8AE', '#7F7A73', '#98A096'];

export function buildDecorShelves(): Built {
  const object = new THREE.Group();
  const colliders: AABB[] = [];
  let seed = 7;
  const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;

  for (const { x, z, length } of LAYOUT.decorShelves) {
    const width = 1.0;
    object.add(box(width, 0.2, length, PALETTE.shelfBase, x, 0.1, z));
    object.add(box(0.08, 1.4, length, PALETTE.shelf, x, 0.9, z));
    for (const y of [0.2, 0.75, 1.3]) {
      if (y > 0.2) object.add(box(width - 0.1, 0.06, length, PALETTE.shelf, x, y - 0.03, z));
      for (const side of [-1, 1]) {
        let cursor = z - length / 2 + 0.08;
        for (;;) {
          const d = 0.22 + random() * 0.2;
          if (cursor + d > z + length / 2 - 0.05) break;
          const h = 0.22 + random() * 0.22;
          const color = FILL[Math.floor(random() * FILL.length)] ?? PALETTE.shelf;
          object.add(box(0.3, h, d, color, x + side * 0.24, y + h / 2, cursor + d / 2));
          cursor += d + 0.05;
        }
      }
    }
    colliders.push(aabb(x, z, width, length));
  }
  return { object, colliders };
}
