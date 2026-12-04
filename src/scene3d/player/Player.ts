import * as THREE from 'three';
import { tag } from '../builders/primitives';
import { PALETTE } from '../layout';
import type { Vec3 } from '../types';

export class Player {
  readonly group: THREE.Group;
  private readonly carriedBox: THREE.Mesh;
  private readonly leftArm: THREE.Mesh;
  private readonly rightArm: THREE.Mesh;
  private walkTime = 0;

  constructor(spawn: Vec3) {
    this.group = new THREE.Group();
    this.group.position.set(spawn.x, 0, spawn.z);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 20),
      new THREE.MeshBasicMaterial({ color: 0x1a222d, transparent: true, opacity: 0.25, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    this.group.add(shadow);

    const bodyMat = new THREE.MeshStandardMaterial({ color: '#1F6FEB', roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.9, 16), bodyMat);
    body.position.y = 0.62;
    body.castShadow = true;
    this.group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 16),
      new THREE.MeshStandardMaterial({ color: '#F5C6A5', roughness: 0.5 }),
    );
    head.position.y = 1.28;
    head.castShadow = true;
    this.group.add(head);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: PALETTE.dark, roughness: 0.4 }),
    );
    visor.position.set(0, 1.31, 0.16);
    this.group.add(visor);

    const armGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.5, 10);
    this.leftArm = new THREE.Mesh(armGeo, bodyMat);
    this.leftArm.position.set(-0.32, 0.72, 0);
    this.group.add(this.leftArm);
    this.rightArm = new THREE.Mesh(armGeo, bodyMat);
    this.rightArm.position.set(0.32, 0.72, 0);
    this.group.add(this.rightArm);

    this.carriedBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.26, 0.28),
      new THREE.MeshStandardMaterial({ color: PALETTE.accent, roughness: 0.5 }),
    );
    this.carriedBox.position.set(0, 0.78, 0.36);
    this.carriedBox.visible = false;
    this.carriedBox.castShadow = true;
    this.group.add(this.carriedBox);

    const playerTag = tag('Tú', 1.1, 0.44, '#1F6FEB', '#FFFFFF');
    playerTag.position.y = 1.95;
    this.group.add(playerTag);
  }

  get position(): THREE.Vector3 {
    return this.group.position;
  }

  setPosition(x: number, z: number): void {
    this.group.position.x = x;
    this.group.position.z = z;
  }

  setRotationY(angle: number): void {
    this.group.rotation.y = angle;
  }

  setCarrying(carrying: boolean): void {
    this.carriedBox.visible = carrying;
    const rot = carrying ? -0.75 : 0;
    this.leftArm.rotation.x = rot;
    this.rightArm.rotation.x = rot;
  }

  updateWalkAnimation(dt: number, isMoving: boolean): void {
    if (!isMoving) {
      this.group.position.y = 0;
      return;
    }
    this.walkTime += dt * 11;
    this.group.position.y = Math.abs(Math.sin(this.walkTime)) * 0.05;
    if (!this.carriedBox.visible) {
      const swing = Math.sin(this.walkTime) * 0.45;
      this.leftArm.rotation.x = swing;
      this.rightArm.rotation.x = -swing;
    }
  }

  dispose(): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        geometries.add(object.geometry);
        materials.add(object.material as THREE.Material);
      } else if (object instanceof THREE.Sprite) {
        object.material.map?.dispose();
        materials.add(object.material);
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }
}
