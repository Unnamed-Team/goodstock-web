import * as THREE from "three";
import type { EnvironmentHandle, Vec3 } from "../scene3d";
import { LAYOUT } from "../scene3d/layout";
import type { AssignmentStatus } from "./api_client";

type Waypoint2D = {
  x: number;
  z: number;
};

type ActorRole = "shopper" | "worker";

type StorePersonMesh = {
  root: THREE.Group;
  body: THREE.Group;
  feet: [THREE.Mesh, THREE.Mesh];
};

type ShopperAgent = {
  mesh: StorePersonMesh;
  queue: Waypoint2D[];
  pauseSeconds: number;
  targetYaw: number | null;
  phase: number;
  swing: number;
  busyPicking: boolean;
};

type WorkerAgent = {
  skuId: string;
  bayX: number;
  mesh: StorePersonMesh;
  queue: Waypoint2D[];
  phase: number;
  swing: number;
  returning: boolean;
  status: AssignmentStatus;
};

const SHOPPER_SHIRTS = ["#3D7DCA", "#E4572E", "#D97706"];
const WORKER_VEST = "#22C55E";
const WORKER_PANTS = "#09090B";
const DOOR_CENTER_X = (LAYOUT.storage.doorMin + LAYOUT.storage.doorMax) / 2;
const SHELF_FRONT_Z = LAYOUT.mainShelf.z + LAYOUT.mainShelf.depth / 2;
const AISLE_Z = SHELF_FRONT_Z + 1.65;
const RESTOCK_Z = SHELF_FRONT_Z + 0.7;
const TRASTIENDA_HOME: Waypoint2D = { x: DOOR_CENTER_X, z: LAYOUT.storage.zMax - 1.3 };
const TRASTIENDA_DOOR_IN: Waypoint2D = { x: DOOR_CENTER_X, z: LAYOUT.storage.zMax - 0.2 };
const TRASTIENDA_DOOR_OUT: Waypoint2D = { x: DOOR_CENTER_X, z: LAYOUT.storage.zMax + 1.1 };
const AISLE_ENTRY: Waypoint2D = { x: DOOR_CENTER_X, z: AISLE_Z };
const CHECKOUT_SPOT: Waypoint2D = {
  x: LAYOUT.checkout.x - LAYOUT.checkout.width / 2 - 1.0,
  z: LAYOUT.checkoutZone.z - 0.2,
};
const BROWSE_SPOTS: Waypoint2D[] = [
  { x: 6.2, z: 3.6 },
  { x: 2.4, z: 3.8 },
  { x: 0.8, z: 0.8 },
  { x: -3.0, z: 0.8 },
  { x: -6.6, z: 1.2 },
  { x: -2.8, z: 1.2 },
];

function createPart(
  geometry: THREE.BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const part = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({ color, flatShading: true }),
  );
  part.position.set(x, y, z);
  part.castShadow = true;
  part.receiveShadow = true;
  return part;
}

function buildPersonMesh(
  shirtColor: string,
  role: ActorRole,
  start: Waypoint2D,
): StorePersonMesh {
  const root = new THREE.Group();
  const body = new THREE.Group();

  root.position.set(start.x, 0, start.z);
  body.add(createPart(new THREE.CapsuleGeometry(0.24, 0.38, 3, 10), shirtColor, 0, 0.66, 0));
  body.add(createPart(new THREE.SphereGeometry(0.22, 10, 8), "#E8B08A", 0, 1.3, 0));

  const headTopColor = role === "worker" ? "#22C55E" : "#3B2A20";
  const headTop = createPart(
    new THREE.SphereGeometry(0.24, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    headTopColor,
    0,
    1.34,
    -0.02,
  );
  headTop.rotation.x = -0.22;
  body.add(headTop);

  for (const side of [-1, 1]) {
    body.add(createPart(new THREE.SphereGeometry(0.032, 6, 4), "#18181B", side * 0.085, 1.3, 0.2));
    body.add(createPart(new THREE.CapsuleGeometry(0.065, 0.28, 2, 6), shirtColor, side * 0.3, 0.68, 0));
  }

  if (role === "worker") {
    body.add(createPart(new THREE.BoxGeometry(0.32, 0.34, 0.18), WORKER_PANTS, 0, 0.72, -0.24));
  }

  const leftFoot = createPart(
    new THREE.BoxGeometry(0.16, 0.18, 0.26),
    "#18181B",
    -0.12,
    0.09,
    0.03,
  );
  const rightFoot = createPart(
    new THREE.BoxGeometry(0.16, 0.18, 0.26),
    "#18181B",
    0.12,
    0.09,
    0.03,
  );
  root.add(leftFoot, rightFoot, body);

  return { root, body, feet: [leftFoot, rightFoot] };
}

function advanceAlongQueue(
  mesh: StorePersonMesh,
  queue: Waypoint2D[],
  speed: number,
  dt: number,
  phase: number,
  swing: number,
  idleYaw: number | null,
): { moved: boolean; phase: number; swing: number } {
  let moved = false;
  const target = queue[0];

  if (target !== undefined) {
    const dx = target.x - mesh.root.position.x;
    const dz = target.z - mesh.root.position.z;
    const distance = Math.hypot(dx, dz);

    if (distance <= 0.08) {
      mesh.root.position.set(target.x, 0, target.z);
      queue.shift();
    } else {
      const step = Math.min(distance, speed * dt);
      mesh.root.position.x += (dx / distance) * step;
      mesh.root.position.z += (dz / distance) * step;
      const desiredAngle = Math.atan2(dx, dz);
      const deltaAngle = Math.atan2(
        Math.sin(desiredAngle - mesh.root.rotation.y),
        Math.cos(desiredAngle - mesh.root.rotation.y),
      );
      mesh.root.rotation.y += deltaAngle * Math.min(1, dt * 12);
      moved = true;
    }
  } else if (idleYaw !== null) {
    const deltaAngle = Math.atan2(
      Math.sin(idleYaw - mesh.root.rotation.y),
      Math.cos(idleYaw - mesh.root.rotation.y),
    );
    mesh.root.rotation.y += deltaAngle * Math.min(1, dt * 8);
  }

  const nextSwing = THREE.MathUtils.damp(swing, moved ? 1 : 0, 12, dt);
  const nextPhase = phase + dt * 11;
  const wave = Math.sin(nextPhase) * nextSwing;
  mesh.body.position.y = Math.abs(wave) * 0.06;
  mesh.body.rotation.z = wave * 0.06;
  mesh.feet[0].position.z = 0.03 + wave * 0.15;
  mesh.feet[1].position.z = 0.03 - wave * 0.15;

  return { moved, phase: nextPhase, swing: nextSwing };
}

export class StoreActorsManager {
  private readonly group = new THREE.Group();
  private readonly shopperGroup = new THREE.Group();
  private readonly shoppers: ShopperAgent[] = [];
  private readonly workers = new Map<string, WorkerAgent>();
  private readonly disposeFromScene: () => void;
  private readonly disposeFrameListener: () => void;
  private shopperCursor = 0;
  private browseCursor = 0;

  constructor(handle: EnvironmentHandle) {
    this.disposeFromScene = handle.addToScene(this.group);
    this.shopperGroup.visible = false;
    this.group.add(this.shopperGroup);

    for (let idx = 0; idx < SHOPPER_SHIRTS.length; idx++) {
      const start = BROWSE_SPOTS[idx % BROWSE_SPOTS.length] ?? { x: 2.0, z: 2.4 };
      const shirt = SHOPPER_SHIRTS[idx] ?? "#3D7DCA";
      const mesh = buildPersonMesh(shirt, "shopper", start);
      this.shopperGroup.add(mesh.root);
      this.shoppers.push({
        mesh,
        queue: [],
        pauseSeconds: 0.4 + idx * 0.7,
        targetYaw: null,
        phase: idx * 1.4,
        swing: 0,
        busyPicking: false,
      });
    }

    this.disposeFrameListener = handle.onFrame((dt) => this.update(dt));
  }

  public setShoppersActive(active: boolean): void {
    this.shopperGroup.visible = active;
  }

  public syncDispatchedTasks(
    activeDispatches: Array<{ skuId: string; status: AssignmentStatus }>,
    anchorsBySku: Record<string, Vec3>,
  ): void {
    const activeMap = new Map<string, AssignmentStatus>();
    for (const item of activeDispatches) {
      if (item.status !== "IDLE") {
        activeMap.set(item.skuId, item.status);
      }
    }

    for (const [skuId, status] of activeMap.entries()) {
      const anchor = anchorsBySku[skuId];
      if (anchor === undefined) {
        continue;
      }
      const existing = this.workers.get(skuId);
      if (existing === undefined) {
        const mesh = buildPersonMesh(WORKER_VEST, "worker", TRASTIENDA_HOME);
        this.group.add(mesh.root);
        this.workers.set(skuId, {
          skuId,
          bayX: anchor.x,
          mesh,
          queue: [
            TRASTIENDA_DOOR_IN,
            TRASTIENDA_DOOR_OUT,
            AISLE_ENTRY,
            { x: anchor.x, z: AISLE_Z },
            { x: anchor.x, z: RESTOCK_Z },
          ],
          phase: 0,
          swing: 0,
          returning: false,
          status,
        });
      } else {
        existing.status = status;
        if (existing.returning) {
          existing.returning = false;
          existing.bayX = anchor.x;
          const inCorridor = existing.mesh.root.position.x < LAYOUT.storage.xMax + 0.3;
          existing.queue = inCorridor
            ? [
                AISLE_ENTRY,
                { x: anchor.x, z: AISLE_Z },
                { x: anchor.x, z: RESTOCK_Z },
              ]
            : [
                { x: existing.mesh.root.position.x, z: AISLE_Z },
                { x: anchor.x, z: AISLE_Z },
                { x: anchor.x, z: RESTOCK_Z },
              ];
        }
      }
    }

    for (const [skuId, worker] of this.workers.entries()) {
      if (!activeMap.has(skuId) && !worker.returning) {
        worker.returning = true;
        worker.status = "IDLE";
        const inCorridor = worker.mesh.root.position.x < LAYOUT.storage.xMax + 0.3;
        worker.queue = inCorridor
          ? [
              TRASTIENDA_DOOR_OUT,
              TRASTIENDA_DOOR_IN,
              TRASTIENDA_HOME,
            ]
          : [
              { x: worker.mesh.root.position.x, z: AISLE_Z },
              AISLE_ENTRY,
              TRASTIENDA_DOOR_OUT,
              TRASTIENDA_DOOR_IN,
              TRASTIENDA_HOME,
            ];
      }
    }
  }

  public notifyShelfDrop(skuId: string, anchorsBySku: Record<string, Vec3>): void {
    const anchor = anchorsBySku[skuId];
    if (!this.shopperGroup.visible || anchor === undefined || this.shoppers.length === 0) {
      return;
    }
    const shopper = this.shoppers[this.shopperCursor % this.shoppers.length];
    this.shopperCursor += 1;
    if (shopper === undefined) {
      return;
    }
    const jitterX = ((this.shopperCursor % 3) - 1) * 0.25;
    shopper.busyPicking = true;
    shopper.pauseSeconds = 0.7;
    shopper.targetYaw = Math.PI;
    shopper.queue = [
      { x: anchor.x + jitterX, z: RESTOCK_Z },
      { x: anchor.x + jitterX, z: AISLE_Z },
      CHECKOUT_SPOT,
    ];
  }

  public dispose(): void {
    this.disposeFrameListener();
    this.disposeFromScene();
    this.workers.clear();
  }

  private updateShoppers(dt: number): void {
    for (const shopper of this.shoppers) {
      if (shopper.queue.length === 0) {
        shopper.pauseSeconds -= dt;
        if (shopper.pauseSeconds <= 0) {
          shopper.busyPicking = false;
          shopper.targetYaw = null;
          this.browseCursor = (this.browseCursor + 1) % BROWSE_SPOTS.length;
          const nextSpot = BROWSE_SPOTS[this.browseCursor] ?? { x: 1.8, z: 2.2 };
          shopper.queue.push(nextSpot);
          shopper.pauseSeconds = 1.4;
        }
      }
      const next = advanceAlongQueue(
        shopper.mesh,
        shopper.queue,
        2.3,
        dt,
        shopper.phase,
        shopper.swing,
        shopper.busyPicking ? shopper.targetYaw : null,
      );
      shopper.phase = next.phase;
      shopper.swing = next.swing;
    }
  }

  private update(dt: number): void {
    if (this.shopperGroup.visible) this.updateShoppers(dt);

    for (const [skuId, worker] of Array.from(this.workers.entries())) {
      const faceShelfYaw = !worker.returning && worker.queue.length === 0 ? Math.PI : null;
      const next = advanceAlongQueue(
        worker.mesh,
        worker.queue,
        3.1,
        dt,
        worker.phase,
        worker.swing,
        faceShelfYaw,
      );
      worker.phase = next.phase;
      worker.swing = next.swing;

      if (worker.status === "RESTOCKING" && worker.queue.length === 0) {
        worker.mesh.body.position.y = Math.abs(Math.sin(worker.phase * 0.7)) * 0.09;
      }

      if (worker.returning && worker.queue.length === 0) {
        this.group.remove(worker.mesh.root);
        this.workers.delete(skuId);
      }
    }
  }
}
