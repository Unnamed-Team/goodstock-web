import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import type { AABB } from '../types';

export type { AABB };

export const aabb = (x: number, z: number, w: number, d: number): AABB => ({
  minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2,
});

export type Built = {
  object: THREE.Group;
  colliders: AABB[];
};

const materials = new Map<string, THREE.MeshLambertMaterial>();
export function flat(color: string): THREE.MeshLambertMaterial {
  let m = materials.get(color);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, flatShading: true });
    materials.set(color, m);
  }
  return m;
}

export function mesh(geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(geometry, flat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function box(w: number, h: number, d: number, color: string, x: number, y: number, z: number): THREE.Mesh {
  return mesh(new THREE.BoxGeometry(w, h, d), color, x, y, z);
}

export function paint(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const count = geometry.getAttribute('position').count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) c.toArray(data, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}

export function mergeStatic(root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true);
  const geometries: THREE.BufferGeometry[] = [];
  const kept: THREE.Mesh[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const material = o.material as THREE.MeshLambertMaterial;
    if (material.map) {
      kept.push(o);
      return;
    }
    const source = o.geometry as THREE.BufferGeometry;
    const g = source.index ? source.toNonIndexed() : source.clone();
    geometries.push(paint(g.applyMatrix4(o.matrixWorld), material.color));
    source.dispose();
  });

  const out = new THREE.Group();
  for (const k of kept) out.attach(k);
  const merged = new THREE.Mesh(
    mergeGeometries(geometries),
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  merged.castShadow = true;
  merged.receiveShadow = true;
  out.add(merged);
  geometries.forEach((g) => g.dispose());
  return out;
}

function textTexture(text: string, width: number, height: number, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round((512 * height) / width);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(canvas.height * 0.55)}px system-ui, sans-serif`;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * 0.92);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function sign(text: string, width: number, height: number, bg: string, fg: string): THREE.Mesh {
  const map = textTexture(text, width, height, bg, fg);
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map }));
}

export function tag(text: string, width: number, height: number, bg: string, fg: string): THREE.Sprite {
  const map = textTexture(text, width, height, bg, fg);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
  sprite.scale.set(width, height, 1);
  sprite.name = text;
  return sprite;
}
