import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAX_UNITS, type EnvironmentProduct, type Quantities, type Vec3 } from '../types';
import { LAYOUT, PALETTE } from '../layout';
import { aabb, box, paint, type Built } from './primitives';

export type Slot = {
  product: EnvironmentProduct;
  units: THREE.InstancedMesh;
  material: THREE.MeshLambertMaterial;
  outline: THREE.LineSegments;
  status: THREE.Group;
  statusMaterial: THREE.MeshBasicMaterial;
  anchor: Vec3;
  tag?: THREE.Sprite;
};

export type MainShelf = Built & { slots: Slot[]; live: THREE.Group };

const GAP = 0.06;
const BOARD = 0.07;
const UNITS_PER_ROW = 5;

export function clampUnits(n: number): number {
  return THREE.MathUtils.clamp(Math.round(n), 0, MAX_UNITS);
}

function unitGeometry({ forma, color, acento, tamano }: EnvironmentProduct): THREE.BufferGeometry {
  const { ancho: w, alto: h, fondo: d } = tamano;
  const part = (g: THREE.BufferGeometry, c: string, y: number): THREE.BufferGeometry =>
    paint(g.translate(0, y, 0), c);
  let parts: THREE.BufferGeometry[];

  if (forma === 'cilindro') {
    const r = w / 2;
    parts = [
      part(new THREE.CylinderGeometry(r, r, h * 0.78, 10), color, h * 0.39),
      part(new THREE.CylinderGeometry(r * 0.4, r, h * 0.14, 10), color, h * 0.85),
      part(new THREE.CylinderGeometry(r * 0.46, r * 0.46, h * 0.08, 10), acento, h * 0.96),
      part(new THREE.CylinderGeometry(r * 1.03, r * 1.03, h * 0.2, 10), acento, h * 0.42),
    ];
  } else if (forma === 'caja-alta') {
    parts = [
      part(new THREE.BoxGeometry(w, h * 0.82, d), color, h * 0.41),
      part(new THREE.BoxGeometry(w * 1.03, h * 0.34, d * 1.03), acento, h * 0.3),
      part(new THREE.BoxGeometry(w, h * 0.18, d * 0.6), acento, h * 0.91),
    ];
  } else {
    parts = [
      part(new THREE.BoxGeometry(w, h, d), color, h / 2),
      part(new THREE.BoxGeometry(w * 0.22, h * 1.03, d * 1.03), acento, h / 2),
    ];
  }
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

function unitPositions(product: EnvironmentProduct, centerX: number): { positions: THREE.Vector3[]; scale: number } {
  const { slotWidth, depth, levels, z } = LAYOUT.mainShelf;
  const { ancho, alto, fondo } = product.tamano;
  const deep = product.forma === 'cilindro' ? ancho : fondo;
  const cols = UNITS_PER_ROW;
  const rows = Math.ceil(MAX_UNITS / (cols * levels.length));
  const levelGap = levels[1] - levels[0] - BOARD;
  const scale = Math.min(
    1,
    (slotWidth - 0.1) / (cols * (ancho + GAP)),
    levelGap / alto,
    depth / (rows * (deep + GAP)),
  );
  const stepX = ancho * scale + GAP;
  const stepZ = deep * scale + GAP;

  const positions = Array.from({ length: MAX_UNITS }, (_, i) => {
    const level = Math.floor(i / cols) % levels.length;
    const row = Math.floor(i / (cols * levels.length));
    return new THREE.Vector3(
      centerX + ((i % cols) - (cols - 1) / 2) * stepX,
      levels[level],
      z + depth / 2 - 0.05 - (deep * scale) / 2 - row * stepZ,
    );
  });
  return { positions, scale };
}

function statusFrame(material: THREE.Material, width: number, height: number): THREE.Group {
  const frame = new THREE.Group();
  const bar = 0.07;
  for (const side of [-1, 1]) {
    const horizontal = new THREE.Mesh(new THREE.BoxGeometry(width, bar, 0.03), material);
    horizontal.position.y = (side * (height - bar)) / 2;
    const vertical = new THREE.Mesh(new THREE.BoxGeometry(bar, height, 0.03), material);
    vertical.position.x = (side * (width - bar)) / 2;
    frame.add(horizontal, vertical);
  }
  return frame;
}

export function buildMainShelf(catalog: readonly EnvironmentProduct[], quantities: Quantities): MainShelf {
  const object = new THREE.Group();
  const live = new THREE.Group();
  const { x, z, slotWidth, depth, levels } = LAYOUT.mainShelf;
  const width = slotWidth * catalog.length;
  const topLevel = levels[levels.length - 1] ?? 1.5;
  const baseLevel = levels[0] ?? 0.3;
  const height = topLevel + 0.7;
  const left = x - width / 2;
  const frontZ = z + depth / 2;

  object.add(box(width + 0.1, baseLevel - BOARD, depth, PALETTE.shelfBase, x, (baseLevel - BOARD) / 2, z));
  object.add(box(width + 0.1, height, 0.08, PALETTE.shelf, x, height / 2, z - depth / 2 - 0.04));
  object.add(box(width + 0.2, 0.14, 0.2, PALETTE.accent, x, height + 0.07, z - depth / 2 - 0.04));
  for (const y of levels) object.add(box(width + 0.1, BOARD, depth, PALETTE.shelf, x, y - BOARD / 2, z));
  for (let i = 0; i <= catalog.length; i++) {
    for (const y of levels) {
      object.add(box(0.04, 0.1, depth, PALETTE.shelfBase, left + i * slotWidth, y + 0.05, z));
    }
  }

  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const slots = catalog.map((product, i): Slot => {
    const cx = left + (i + 0.5) * slotWidth;
    const tag = product.forma === 'caja-alta' ? product.acento : product.color;
    for (const y of levels) object.add(box(slotWidth * 0.7, BOARD, 0.03, tag, cx, y - BOARD / 2, frontZ + 0.015));

    const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const units = new THREE.InstancedMesh(unitGeometry(product), material, MAX_UNITS);
    const { positions, scale } = unitPositions(product, cx);
    const size = new THREE.Vector3(scale, scale, scale);
    positions.forEach((p, n) => units.setMatrixAt(n, matrix.compose(p, rotation, size)));
    units.computeBoundingSphere();
    units.count = clampUnits(quantities[product.sku] ?? 0);
    units.castShadow = true;
    units.receiveShadow = true;

    const frame = new THREE.BoxGeometry(slotWidth - 0.08, height - levels[0] + 0.04, depth + 0.08);
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(frame),
      new THREE.LineBasicMaterial({ color: PALETTE.accent }),
    );
    frame.dispose();
    outline.position.set(cx, (height + levels[0]) / 2, z);
    outline.visible = false;
    const statusMaterial = new THREE.MeshBasicMaterial();
    const status = statusFrame(statusMaterial, slotWidth - 0.14, height - levels[0] - 0.04);
    status.position.set(cx, (height + levels[0]) / 2, z - depth / 2 + 0.02);
    status.visible = false;
    live.add(units, outline, status);

    return {
      product, units, material, outline, status, statusMaterial,
      anchor: { x: cx, y: height, z },
    };
  });

  return { object, live, slots, colliders: [aabb(x, z - 0.04, width + 0.1, depth + 0.08)] };
}
