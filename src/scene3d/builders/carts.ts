import * as THREE from 'three';
import { LAYOUT, PALETTE } from '../layout';
import { aabb, box, mesh, type AABB, type Built } from './primitives';

export function buildCarts(): Built {
  const object = new THREE.Group();
  const colliders: AABB[] = [];

  for (const { x, z } of LAYOUT.carts) {
    const cart = new THREE.Group();
    cart.position.set(x, 0, z);
    cart.add(box(0.8, 0.05, 0.55, PALETTE.shelfBase, 0, 0.45, 0));
    for (const s of [-1, 1]) {
      cart.add(box(0.8, 0.35, 0.04, PALETTE.shelfBase, 0, 0.64, s * 0.27));
      cart.add(box(0.04, 0.35, 0.55, PALETTE.shelfBase, s * 0.4, 0.64, 0));
      for (const wx of [-0.3, 0.3]) {
        const wheel = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 8), PALETTE.dark, wx, 0.08, s * 0.22);
        wheel.rotation.x = Math.PI / 2;
        cart.add(wheel);
        cart.add(box(0.04, 0.32, 0.04, PALETTE.dark, wx, 0.27, s * 0.22));
      }
    }
    cart.add(box(0.06, 0.06, 0.62, PALETTE.accent, 0.5, 0.9, 0));
    for (const s of [-1, 1]) cart.add(box(0.14, 0.04, 0.04, PALETTE.dark, 0.44, 0.84, s * 0.27));
    object.add(cart);
    colliders.push(aabb(x + 0.05, z, 0.96, 0.62));
  }
  return { object, colliders };
}
