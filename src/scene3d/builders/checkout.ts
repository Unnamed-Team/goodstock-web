import * as THREE from 'three';
import { LAYOUT, PALETTE } from '../layout';
import { aabb, box, mesh, sign, type Built } from './primitives';

export function buildCheckout(): Built {
  const object = new THREE.Group();
  const { x, z, width, length } = LAYOUT.checkout;

  object.add(box(width, 0.85, length, PALETTE.wall, x, 0.425, z));
  object.add(box(width + 0.1, 0.08, length + 0.1, PALETTE.shelf, x, 0.89, z));
  object.add(box(width * 0.65, 0.04, length * 0.55, PALETTE.dark, x, 0.95, z + length * 0.18));
  for (const end of [-1, 1]) {
    const roller = mesh(new THREE.CylinderGeometry(0.05, 0.05, width * 0.7, 8), PALETTE.shelfBase,
      x, 0.95, z + length * (0.18 + end * 0.29));
    roller.rotation.z = Math.PI / 2;
    object.add(roller);
  }
  const posZ = z - length * 0.3;
  object.add(box(0.1, 0.35, 0.1, PALETTE.dark, x, 1.1, posZ));
  object.add(box(0.12, 0.4, 0.55, PALETTE.dark, x, 1.45, posZ));
  object.add(box(0.02, 0.3, 0.45, '#7FD1E8', x + 0.07, 1.45, posZ));
  object.add(box(0.22, 0.12, 0.18, PALETTE.accent, x + 0.2, 0.99, posZ + 0.4));
  object.add(box(width + 0.04, 0.16, length + 0.04, PALETTE.accent, x, 0.62, z));

  const zone = LAYOUT.checkoutZone;
  for (const side of [-1, 1]) {
    object.add(box(zone.width, 0.02, 0.08, PALETTE.accent, zone.x, 0.011, zone.z + (side * zone.depth) / 2));
    object.add(box(0.08, 0.02, zone.depth, PALETTE.accent, zone.x + (side * zone.width) / 2, 0.011, zone.z));
  }
  const text = sign('PAGAR', 1.2, 0.4, PALETTE.accent, PALETTE.dark);
  text.rotation.set(-Math.PI / 2, Math.PI / 4, 0, 'YXZ');
  text.position.set(zone.x, 0.025, zone.z);
  object.add(text);

  return { object, colliders: [aabb(x, z, width + 0.1, length + 0.1)] };
}
