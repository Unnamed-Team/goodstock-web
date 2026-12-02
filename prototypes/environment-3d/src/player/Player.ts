import * as THREE from 'three';
import type { AABB } from '../environment';

function mesh(geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number): THREE.Mesh {
  const part = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  part.position.set(x, y, z);
  part.castShadow = true;
  part.receiveShadow = true;
  return part;
}

const SPEED = 3.6;
const RADIUS = 0.3;

const KEY_DIRECTIONS: Record<string, [number, number]> = {
  KeyW: [-1, -1], ArrowUp: [-1, -1],
  KeyS: [1, 1], ArrowDown: [1, 1],
  KeyA: [-1, 1], ArrowLeft: [-1, 1],
  KeyD: [1, -1], ArrowRight: [1, -1],
};

export class Player {
  readonly object = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly feet: THREE.Mesh[] = [];
  private readonly pressed = new Set<string>();
  private target: THREE.Vector2 | null = null;
  private phase = 0;
  private swing = 0;
  private enabled = true;

  constructor(start: { x: number; z: number }, private readonly colliders: readonly AABB[]) {
    this.object.position.set(start.x, 0, start.z);
    this.object.rotation.y = Math.PI / 4;

    this.body.add(mesh(new THREE.CapsuleGeometry(0.26, 0.4, 3, 10), '#E4572E', 0, 0.68, 0));
    this.body.add(mesh(new THREE.SphereGeometry(0.24, 10, 8), '#E8B08A', 0, 1.34, 0));
    const hair = mesh(new THREE.SphereGeometry(0.26, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), '#3B2A20', 0, 1.38, -0.02);
    hair.rotation.x = -0.25;
    this.body.add(hair);
    for (const s of [-1, 1]) {
      this.body.add(mesh(new THREE.SphereGeometry(0.035, 6, 4), '#2B3440', s * 0.09, 1.34, 0.22));
      this.body.add(mesh(new THREE.CapsuleGeometry(0.07, 0.3, 2, 6), '#E4572E', s * 0.32, 0.7, 0));
      const foot = mesh(new THREE.BoxGeometry(0.17, 0.2, 0.28), '#2B3440', s * 0.13, 0.1, 0.03);
      this.feet.push(foot);
      this.object.add(foot);
    }
    this.body.add(mesh(new THREE.BoxGeometry(0.32, 0.36, 0.16), '#3D7DCA', 0, 0.76, -0.3));
    this.object.add(this.body);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  get position(): THREE.Vector3 {
    return this.object.position;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.pressed.clear();
      this.target = null;
    }
  }

  moveTo(x: number, z: number): void {
    if (this.enabled) this.target = new THREE.Vector2(x, z);
  }

  update(dt: number): void {
    let dx = 0;
    let dz = 0;
    for (const code of this.pressed) {
      dx += KEY_DIRECTIONS[code][0];
      dz += KEY_DIRECTIONS[code][1];
    }

    let step = SPEED * dt;
    const keyboard = dx !== 0 || dz !== 0;
    if (!keyboard && this.target) {
      dx = this.target.x - this.position.x;
      dz = this.target.y - this.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.03) {
        this.target = null;
        dx = dz = 0;
      }
      step = Math.min(step, distance);
    }

    const length = Math.hypot(dx, dz);
    let moved = false;
    if (length > 0) {
      const mx = (dx / length) * step;
      const mz = (dz / length) * step;
      const okX = this.tryMove(mx, 0);
      const okZ = this.tryMove(0, mz);
      moved = (okX && Math.abs(mx) > 1e-4) || (okZ && Math.abs(mz) > 1e-4);
      if (!keyboard && (!okX || !okZ)) this.target = null;
      this.turnTowards(Math.atan2(dx, dz), dt);
    }

    this.swing = THREE.MathUtils.damp(this.swing, moved ? 1 : 0, 12, dt);
    this.phase += dt * 11;
    const wave = Math.sin(this.phase) * this.swing;
    this.body.position.y = Math.abs(wave) * 0.07;
    this.body.rotation.z = wave * 0.07;
    this.feet[0].position.z = 0.03 + wave * 0.16;
    this.feet[1].position.z = 0.03 - wave * 0.16;
  }

  private tryMove(mx: number, mz: number): boolean {
    const x = this.position.x + mx;
    const z = this.position.z + mz;
    const blocked = this.colliders.some(
      (c) => x + RADIUS > c.minX && x - RADIUS < c.maxX && z + RADIUS > c.minZ && z - RADIUS < c.maxZ,
    );
    if (!blocked) this.position.set(x, 0, z);
    return !blocked;
  }

  private turnTowards(angle: number, dt: number): void {
    const current = this.object.rotation.y;
    const delta = Math.atan2(Math.sin(angle - current), Math.cos(angle - current));
    this.object.rotation.y = current + delta * Math.min(1, dt * 14);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled || !(e.code in KEY_DIRECTIONS)) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    this.pressed.add(e.code);
    this.target = null;
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.pressed.delete(e.code);
  };

  private readonly onBlur = (): void => this.pressed.clear();
}
