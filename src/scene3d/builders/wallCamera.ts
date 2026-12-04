import * as THREE from 'three';
import { LAYOUT, PALETTE } from '../layout';
import { box, mesh, type Built } from './primitives';

export function buildWallCamera(): Built {
  const object = new THREE.Group();
  const { x, y, z, targetX, targetY, targetZ } = LAYOUT.wallCamera;

  object.add(box(0.22, 0.22, 0.06, PALETTE.dark, x, y, z + 0.03));
  object.add(box(0.06, 0.06, 0.26, PALETTE.shelfBase, x, y, z + 0.19));

  const head = new THREE.Group();
  head.position.set(x, y, z + 0.32);
  head.lookAt(targetX, targetY, targetZ);

  head.add(box(0.24, 0.18, 0.36, PALETTE.shelf, 0, 0, 0));
  head.add(box(0.26, 0.04, 0.4, PALETTE.dark, 0, 0.1, 0.03));

  const lens = mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 12), PALETTE.dark, 0, -0.01, 0.21);
  lens.rotation.x = Math.PI / 2;
  head.add(lens);

  head.add(box(0.05, 0.05, 0.04, PALETTE.status.ok, 0.07, 0.05, 0.19));

  object.add(head);

  return { object, colliders: [] };
}
