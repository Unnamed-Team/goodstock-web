import * as THREE from 'three';
import type { InteractionZone, Vec3 } from '../types';

const COLORS = { bay: '#D6006E', checkout: '#005BD6', tag: '#111111' };

function footprint({ minX, maxX, minZ, maxZ }: InteractionZone['area'], color: string): THREE.LineSegments {
  const plane = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ).rotateX(-Math.PI / 2);
  const lines = new THREE.LineSegments(
    new THREE.EdgesGeometry(plane),
    new THREE.LineBasicMaterial({ color, depthTest: false }),
  );
  plane.dispose();
  lines.position.set((minX + maxX) / 2, 0.03, (minZ + maxZ) / 2);
  return lines;
}

function marker(point: Vec3, color: string): THREE.Mesh {
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 6),
    new THREE.MeshBasicMaterial({ color, depthTest: false }),
  );
  dot.position.set(point.x, point.y, point.z);
  dot.renderOrder = 1;
  return dot;
}

export function buildDebugOverlay(zones: readonly InteractionZone[], tagSpots: readonly Vec3[]): THREE.Group {
  const overlay = new THREE.Group();
  overlay.name = 'debug';
  for (const zone of zones) {
    overlay.add(footprint(zone.area, COLORS[zone.kind]), marker(zone.labelAnchor, COLORS[zone.kind]));
  }
  for (const spot of tagSpots) overlay.add(marker(spot, COLORS.tag));
  return overlay;
}
