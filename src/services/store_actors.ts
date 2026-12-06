import * as THREE from "three";
import type { EnvironmentHandle, Vec3 } from "../scene3d";
import { LAYOUT, PALETTE } from "../scene3d/layout";
import type {
  ActiveShopperCart,
  AssignmentStatus,
  MisplacedItem,
} from "./api_client";

type Waypoint2D = {
  x: number;
  z: number;
};

type ActorRole = "shopper" | "worker";

type StorePersonMesh = {
  root: THREE.Group;
  body: THREE.Group;
  feet: [THREE.Mesh, THREE.Mesh];
  cartSlots: THREE.Mesh[];
  carryMesh: THREE.Mesh | null;
};

type PendingDropState = {
  skuId: string;
  dropKey: string;
  color: string;
  yaw: number;
  placed: boolean;
};

type ShopperAgent = {
  mesh: StorePersonMesh;
  queue: Waypoint2D[];
  pauseSeconds: number;
  targetYaw: number | null;
  phase: number;
  swing: number;
  busyPicking: boolean;
  lastCartSignature: string;
  baseCartColors: string[];
  pendingDrop: PendingDropState | null;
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

type RetrievalStage = "to_misplaced" | "to_bay" | "returning";

type RetrievalWorkerAgent = {
  dropId: string;
  skuId: string;
  homeX: number;
  color: string;
  mesh: StorePersonMesh;
  queue: Waypoint2D[];
  phase: number;
  swing: number;
  stage: RetrievalStage;
};

const SHOPPER_SHIRTS = ["#3D7DCA", "#E4572E", "#D97706"];
const WORKER_VEST = "#1F4FD1";
const WORKER_PANTS = "#17222E";
const MAX_CART_SLOTS = 6;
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

const CART_SLOT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-0.13, -0.18],
  [0.13, -0.18],
  [-0.13, 0.0],
  [0.13, 0.0],
  [-0.13, 0.18],
  [0.13, 0.18],
];

function laneXForPoint(pt: Waypoint2D): number {
  if (pt.z < -1.4) {
    return 6.8;
  }
  if (pt.z > 1.8) {
    if (pt.x < -5.8) {
      return -6.8;
    }
    if (pt.x < -1.8) {
      return -3.2;
    }
    return Math.max(0.4, pt.x);
  }
  return pt.x;
}

function buildFloorRoute(from: Waypoint2D, to: Waypoint2D): Waypoint2D[] {
  const fromLaneX = laneXForPoint(from);
  const toLaneX = laneXForPoint(to);
  const points: Waypoint2D[] = [];
  const pushPoint = (pt: Waypoint2D): void => {
    const prev = points[points.length - 1];
    if (prev !== undefined && Math.hypot(prev.x - pt.x, prev.z - pt.z) < 0.12) {
      return;
    }
    points.push(pt);
  };

  if (from.z > 1.8 || from.z < -1.4) {
    pushPoint({ x: fromLaneX, z: from.z });
    pushPoint({ x: fromLaneX, z: AISLE_Z });
  } else if (Math.abs(from.z - AISLE_Z) > 0.35 && (to.z > 1.8 || to.z < -1.4)) {
    pushPoint({ x: from.x, z: AISLE_Z });
  }

  if (to.z > 1.8 || to.z < -1.4) {
    pushPoint({ x: toLaneX, z: AISLE_Z });
    pushPoint({ x: toLaneX, z: to.z });
    pushPoint(to);
  } else {
    pushPoint({ x: to.x, z: AISLE_Z });
    pushPoint(to);
  }
  return points;
}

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

function buildShopperCartGroup(): { cartGroup: THREE.Group; slots: THREE.Mesh[] } {
  const cartGroup = new THREE.Group();
  cartGroup.position.set(0, 0, 0.72);

  cartGroup.add(createPart(new THREE.BoxGeometry(0.54, 0.04, 0.72), PALETTE.shelfBase, 0, 0.42, 0));
  for (const s of [-1, 1]) {
    cartGroup.add(
      createPart(new THREE.BoxGeometry(0.04, 0.3, 0.72), PALETTE.shelfBase, s * 0.27, 0.58, 0),
    );
    cartGroup.add(
      createPart(new THREE.BoxGeometry(0.54, 0.3, 0.04), PALETTE.shelfBase, 0, 0.58, s * 0.36),
    );
    for (const wz of [-0.26, 0.26]) {
      const wheel = createPart(
        new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8),
        PALETTE.dark,
        s * 0.21,
        0.06,
        wz,
      );
      wheel.rotation.z = Math.PI / 2;
      cartGroup.add(wheel);
      cartGroup.add(
        createPart(new THREE.BoxGeometry(0.035, 0.3, 0.035), PALETTE.dark, s * 0.21, 0.24, wz),
      );
    }
    cartGroup.add(
      createPart(new THREE.BoxGeometry(0.035, 0.035, 0.14), PALETTE.dark, s * 0.25, 0.76, -0.39),
    );
  }
  cartGroup.add(
    createPart(new THREE.BoxGeometry(0.58, 0.05, 0.05), PALETTE.accent, 0, 0.82, -0.44),
  );

  const slots: THREE.Mesh[] = CART_SLOT_OFFSETS.map(([ox, oz]) => {
    const slotMesh = createPart(
      new THREE.BoxGeometry(0.18, 0.2, 0.16),
      "#4FA8E8",
      ox,
      0.55,
      oz,
    );
    slotMesh.visible = false;
    cartGroup.add(slotMesh);
    return slotMesh;
  });

  return { cartGroup, slots };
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

  const headTopColor = role === "worker" ? "#1F4FD1" : "#3B2A20";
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
    body.add(
      createPart(new THREE.CapsuleGeometry(0.065, 0.28, 2, 6), shirtColor, side * 0.3, 0.68, 0),
    );
  }

  let carryMesh: THREE.Mesh | null = null;
  if (role === "worker") {
    body.add(createPart(new THREE.BoxGeometry(0.32, 0.34, 0.18), WORKER_PANTS, 0, 0.72, -0.24));
    carryMesh = createPart(new THREE.BoxGeometry(0.24, 0.24, 0.22), "#F59E0B", 0, 0.76, 0.34);
    carryMesh.visible = false;
    body.add(carryMesh);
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

  let cartSlots: THREE.Mesh[] = [];
  if (role === "shopper") {
    const { cartGroup, slots } = buildShopperCartGroup();
    root.add(cartGroup);
    cartSlots = slots;
  }

  return { root, body, feet: [leftFoot, rightFoot], cartSlots, carryMesh };
}

function dropPositionKey(skuId: string, pos: Vec3): string {
  return `${skuId}|${pos.x.toFixed(2)},${pos.y.toFixed(2)},${pos.z.toFixed(2)}`;
}

function standTargetForDropPos(pos: Vec3): { spot: Waypoint2D; yaw: number } {
  for (const shelf of LAYOUT.decorShelves) {
    if (
      Math.abs(pos.x - shelf.x) <= 0.7 &&
      Math.abs(pos.z - shelf.z) <= shelf.length / 2 + 0.35
    ) {
      const eastSide = pos.x >= shelf.x;
      return {
        spot: {
          x: eastSide ? shelf.x + 1.55 : shelf.x - 1.55,
          z: pos.z,
        },
        yaw: eastSide ? -Math.PI / 2 : Math.PI / 2,
      };
    }
  }
  return { spot: { x: pos.x, z: pos.z }, yaw: 0 };
}

function buildMisplacedMarker(pos: Vec3, color: string): THREE.Group {
  const marker = new THREE.Group();
  marker.position.set(pos.x, pos.y, pos.z);
  marker.add(createPart(new THREE.BoxGeometry(0.24, 0.26, 0.22), color, 0, 0.13, 0));
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.22, 18),
    new THREE.MeshBasicMaterial({
      color: "#F59E0B",
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.018;
  marker.add(ring);
  return marker;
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
  private readonly misplacedGroup = new THREE.Group();
  private readonly shoppers: ShopperAgent[] = [];
  private readonly workers = new Map<string, WorkerAgent>();
  private readonly retrievalWorkers = new Map<string, RetrievalWorkerAgent>();
  private readonly misplacedMarkers = new Map<string, THREE.Group>();
  private readonly misplacedDropKeys = new Map<string, string>();
  private readonly disposeFromScene: () => void;
  private readonly disposeFrameListener: () => void;
  private shopperCursor = 0;
  private browseCursor = 0;

  constructor(handle: EnvironmentHandle) {
    this.disposeFromScene = handle.addToScene(this.group);
    this.shopperGroup.visible = false;
    this.group.add(this.shopperGroup, this.misplacedGroup);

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
        lastCartSignature: "",
        baseCartColors: [],
        pendingDrop: null,
      });
    }

    this.disposeFrameListener = handle.onFrame((dt) => this.update(dt));
  }

  private applyShopperCartSlots(shopper: ShopperAgent): void {
    const colors = [...shopper.baseCartColors];
    if (
      shopper.pendingDrop !== null &&
      !shopper.pendingDrop.placed &&
      colors.length < MAX_CART_SLOTS
    ) {
      colors.push(shopper.pendingDrop.color);
    }
    for (let i = 0; i < shopper.mesh.cartSlots.length; i++) {
      const slotMesh = shopper.mesh.cartSlots[i];
      if (slotMesh === undefined) {
        continue;
      }
      const unitColor = colors[i];
      if (unitColor !== undefined) {
        slotMesh.visible = true;
        const mat = slotMesh.material;
        if (mat instanceof THREE.MeshLambertMaterial) {
          mat.color.set(unitColor);
        }
      } else {
        slotMesh.visible = false;
      }
    }
  }

  private revealMarkerByDropKey(dropKey: string): void {
    for (const [dropId, marker] of this.misplacedMarkers.entries()) {
      if (this.misplacedDropKeys.get(dropId) === dropKey && !this.retrievalWorkers.has(dropId)) {
        marker.visible = true;
      }
    }
  }

  public setShoppersActive(active: boolean): void {
    this.shopperGroup.visible = active;
  }

  public syncActiveCarts(
    activeCarts: readonly ActiveShopperCart[],
    anchorsBySku: Record<string, Vec3>,
    skuToRepSku: Map<string, string>,
    skuColorBySku: Map<string, string>,
  ): void {
    for (const cart of activeCarts) {
      const shopper = this.shoppers[cart.shopper_slot];
      if (shopper === undefined) {
        continue;
      }

      const unitColors: string[] = [];
      for (const line of cart.items) {
        const color = skuColorBySku.get(line.sku_id) ?? "#4FA8E8";
        for (let i = 0; i < line.quantity && unitColors.length < MAX_CART_SLOTS; i++) {
          unitColors.push(color);
        }
      }
      shopper.baseCartColors = unitColors;

      const sig = `${cart.phase}|${cart.total_units}|${cart.target_sku_id ?? ""}|${
        cart.target_position ? `${cart.target_position.x},${cart.target_position.y},${cart.target_position.z}` : ""
      }`;
      if (sig === shopper.lastCartSignature) {
        this.applyShopperCartSlots(shopper);
        continue;
      }
      shopper.lastCartSignature = sig;

      if (cart.phase !== "DROPPING_MISPLACED" && shopper.pendingDrop !== null) {
        if (!shopper.pendingDrop.placed) {
          this.revealMarkerByDropKey(shopper.pendingDrop.dropKey);
        }
        shopper.pendingDrop = null;
      }

      const curPos: Waypoint2D = {
        x: shopper.mesh.root.position.x,
        z: shopper.mesh.root.position.z,
      };
      if (cart.phase === "CHECKOUT") {
        shopper.busyPicking = true;
        shopper.pauseSeconds = 1.4;
        shopper.targetYaw = Math.PI / 2;
        shopper.queue = buildFloorRoute(curPos, CHECKOUT_SPOT);
      } else if (
        cart.phase === "DROPPING_MISPLACED" &&
        cart.target_sku_id !== null &&
        cart.target_position !== null
      ) {
        const stand = standTargetForDropPos(cart.target_position);
        const dropColor = skuColorBySku.get(cart.target_sku_id) ?? "#F59E0B";
        const dropKey = dropPositionKey(cart.target_sku_id, cart.target_position);
        shopper.pendingDrop = {
          skuId: cart.target_sku_id,
          dropKey,
          color: dropColor,
          yaw: stand.yaw,
          placed: false,
        };
        shopper.busyPicking = true;
        shopper.pauseSeconds = 0.9;
        shopper.targetYaw = stand.yaw;
        shopper.queue = buildFloorRoute(curPos, stand.spot);
      } else if (cart.phase === "PICKING" && cart.target_sku_id !== null) {
        const repSku = skuToRepSku.get(cart.target_sku_id) ?? cart.target_sku_id;
        const anchor = anchorsBySku[repSku];
        if (anchor !== undefined) {
          const jitter = ((cart.shopper_slot % 3) - 1) * 0.22;
          shopper.busyPicking = true;
          shopper.pauseSeconds = 0.8;
          shopper.targetYaw = Math.PI;
          shopper.queue = buildFloorRoute(curPos, {
            x: anchor.x + jitter,
            z: RESTOCK_Z,
          });
        }
      }

      this.applyShopperCartSlots(shopper);
    }
  }

  public syncMisplacedItems(
    misplacedItems: readonly MisplacedItem[],
    anchorsBySku: Record<string, Vec3>,
    bayIdToRepSku: Map<string, string>,
    skuColorBySku: Map<string, string>,
  ): void {
    const activeById = new Map<string, MisplacedItem>();
    for (const item of misplacedItems) {
      if (item.status !== "RECOVERED") {
        activeById.set(item.drop_id, item);
      }
    }

    for (const [dropId, marker] of Array.from(this.misplacedMarkers.entries())) {
      if (!activeById.has(dropId)) {
        this.misplacedGroup.remove(marker);
        this.misplacedMarkers.delete(dropId);
        this.misplacedDropKeys.delete(dropId);
      }
    }

    const unplacedDropKeys = new Set<string>();
    for (const shopper of this.shoppers) {
      if (shopper.pendingDrop !== null && !shopper.pendingDrop.placed) {
        unplacedDropKeys.add(shopper.pendingDrop.dropKey);
      }
    }

    for (const [dropId, item] of activeById.entries()) {
      const color = skuColorBySku.get(item.sku_id) ?? "#F59E0B";
      const dropKey = dropPositionKey(item.sku_id, item.position);
      this.misplacedDropKeys.set(dropId, dropKey);

      if (!this.misplacedMarkers.has(dropId)) {
        const marker = buildMisplacedMarker(item.position, color);
        marker.visible = !unplacedDropKeys.has(dropKey);
        this.misplacedGroup.add(marker);
        this.misplacedMarkers.set(dropId, marker);
      }

      if (item.status === "RETRIEVAL_DISPATCHED" && !this.retrievalWorkers.has(dropId)) {
        const repSku = bayIdToRepSku.get(item.home_bay_id);
        const homeAnchor = repSku !== undefined ? anchorsBySku[repSku] : undefined;
        const homeX = homeAnchor?.x ?? 0.25;
        const stand = standTargetForDropPos(item.position);
        const mesh = buildPersonMesh(WORKER_VEST, "worker", TRASTIENDA_HOME);
        this.group.add(mesh.root);
        const toDrop = buildFloorRoute(AISLE_ENTRY, stand.spot);
        this.retrievalWorkers.set(dropId, {
          dropId,
          skuId: item.sku_id,
          homeX,
          color,
          mesh,
          queue: [TRASTIENDA_DOOR_IN, TRASTIENDA_DOOR_OUT, AISLE_ENTRY, ...toDrop],
          phase: 0,
          swing: 0,
          stage: "to_misplaced",
        });
      }
    }

    for (const [dropId, worker] of this.retrievalWorkers.entries()) {
      if (!activeById.has(dropId) && worker.stage !== "returning") {
        worker.stage = "returning";
        if (worker.mesh.carryMesh !== null) {
          worker.mesh.carryMesh.visible = false;
        }
        const cur: Waypoint2D = {
          x: worker.mesh.root.position.x,
          z: worker.mesh.root.position.z,
        };
        const toAisle = buildFloorRoute(cur, AISLE_ENTRY);
        worker.queue = [...toAisle, TRASTIENDA_DOOR_OUT, TRASTIENDA_DOOR_IN, TRASTIENDA_HOME];
      }
    }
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
    if (shopper === undefined || shopper.queue.length > 0) {
      return;
    }
    const jitterX = ((this.shopperCursor % 3) - 1) * 0.25;
    shopper.busyPicking = true;
    shopper.pauseSeconds = 0.7;
    shopper.targetYaw = Math.PI;
    shopper.queue = buildFloorRoute(
      { x: shopper.mesh.root.position.x, z: shopper.mesh.root.position.z },
      { x: anchor.x + jitterX, z: RESTOCK_Z },
    );
  }

  public dispose(): void {
    this.disposeFrameListener();
    this.disposeFromScene();
    this.workers.clear();
    this.retrievalWorkers.clear();
    this.misplacedMarkers.clear();
    this.misplacedDropKeys.clear();
  }

  private updateShoppers(dt: number): void {
    for (const shopper of this.shoppers) {
      if (
        shopper.queue.length === 0 &&
        shopper.pendingDrop !== null &&
        !shopper.pendingDrop.placed
      ) {
        shopper.pendingDrop.placed = true;
        this.applyShopperCartSlots(shopper);
        this.revealMarkerByDropKey(shopper.pendingDrop.dropKey);
      }

      if (shopper.queue.length === 0) {
        shopper.pauseSeconds -= dt;
        if (shopper.pauseSeconds <= 0) {
          shopper.busyPicking = false;
          shopper.targetYaw = null;
          this.browseCursor = (this.browseCursor + 1) % BROWSE_SPOTS.length;
          const nextSpot = BROWSE_SPOTS[this.browseCursor] ?? { x: 1.8, z: 2.2 };
          shopper.queue = buildFloorRoute(
            { x: shopper.mesh.root.position.x, z: shopper.mesh.root.position.z },
            nextSpot,
          );
          shopper.pauseSeconds = 1.4;
        }
      }
      const next = advanceAlongQueue(
        shopper.mesh,
        shopper.queue,
        2.5,
        dt,
        shopper.phase,
        shopper.swing,
        shopper.busyPicking ? shopper.targetYaw : null,
      );
      shopper.phase = next.phase;
      shopper.swing = next.swing;
    }
  }

  private updateRetrievalWorkers(dt: number): void {
    for (const [dropId, worker] of Array.from(this.retrievalWorkers.entries())) {
      const idleYaw = worker.stage === "to_bay" && worker.queue.length === 0 ? Math.PI : null;
      const next = advanceAlongQueue(
        worker.mesh,
        worker.queue,
        3.2,
        dt,
        worker.phase,
        worker.swing,
        idleYaw,
      );
      worker.phase = next.phase;
      worker.swing = next.swing;

      if (worker.queue.length === 0) {
        if (worker.stage === "to_misplaced") {
          const marker = this.misplacedMarkers.get(dropId);
          if (marker !== undefined) {
            marker.visible = false;
          }
          if (worker.mesh.carryMesh !== null) {
            worker.mesh.carryMesh.visible = true;
            const mat = worker.mesh.carryMesh.material;
            if (mat instanceof THREE.MeshLambertMaterial) {
              mat.color.set(worker.color);
            }
          }
          worker.stage = "to_bay";
          const cur: Waypoint2D = {
            x: worker.mesh.root.position.x,
            z: worker.mesh.root.position.z,
          };
          worker.queue = buildFloorRoute(cur, { x: worker.homeX, z: RESTOCK_Z });
        } else if (worker.stage === "returning") {
          this.group.remove(worker.mesh.root);
          this.retrievalWorkers.delete(dropId);
        }
      }
    }
  }

  private update(dt: number): void {
    if (this.shopperGroup.visible) {
      this.updateShoppers(dt);
    }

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

    this.updateRetrievalWorkers(dt);
  }
}
