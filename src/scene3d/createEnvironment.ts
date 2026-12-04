import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildCarts } from './builders/carts';
import { buildCheckout } from './builders/checkout';
import { buildDebugOverlay } from './builders/debugOverlay';
import { buildDecorShelves } from './builders/decorShelf';
import { buildFridge } from './builders/fridge';
import { buildMainShelf, clampUnits, type Slot } from './builders/mainShelf';
import { aabb, mergeStatic, tag } from './builders/primitives';
import { buildRoom } from './builders/room';
import { buildStorage } from './builders/storage';
import { buildWallCamera } from './builders/wallCamera';
import { LAYOUT, PALETTE } from './layout';
import type {
  AABB, BayStatus, EnvironmentHandle, EnvironmentOptions, FloorPlane, InteractionZone, Vec3,
} from './types';

const AZIMUTH = Math.PI / 4;
const ELEVATION = THREE.MathUtils.degToRad(35);
const ZOOM = { initial: 1, min: 0.65, max: 6.5 };
const BAY_ZONE_DEPTH = 1.4;
const TAG = { width: 1.82, height: 0.36, lift: 0.15, towardCamera: 0.95 };
const BAY_LABEL_LIFT = 0.45;

export function createEnvironment(options: EnvironmentOptions): EnvironmentHandle {
  return new StoreEnvironment(options);
}

class StoreEnvironment implements EnvironmentHandle {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  private readonly slots: Slot[];
  private readonly colliders: AABB[];
  private readonly lowFx: boolean;
  private readonly fixedCamera: boolean;
  private readonly checkoutMarker?: THREE.Sprite;
  private readonly frameListeners = new Set<(dt: number) => void>();
  private readonly timer = new THREE.Timer();
  private readonly focus = new THREE.Vector3(0, 0.6, 0);
  private target: Vec3 | null = null;
  private autoFocusActive = false;
  private controls?: OrbitControls;
  private renderer?: THREE.WebGLRenderer;
  private observer?: ResizeObserver;
  private insets = { right: 0, bottom: 0 };
  private disposed = false;

  constructor({ catalog, quantities, storeName, lowFx = false, debug = false, fixedCamera = false }: EnvironmentOptions) {
    this.lowFx = lowFx;
    this.fixedCamera = fixedCamera;
    this.scene.background = new THREE.Color(PALETTE.background);

    const shelf = buildMainShelf(catalog, quantities);
    const parts = [
      buildRoom(storeName), buildStorage(), buildDecorShelves(), buildCheckout(),
      buildCarts(), buildFridge(), buildWallCamera(), shelf,
    ];
    const statics = new THREE.Group();
    parts.forEach((p) => statics.add(p.object));
    this.slots = shelf.slots;
    this.colliders = parts.flatMap((p) => p.colliders);
    this.scene.add(mergeStatic(statics), shelf.live);
    if (fixedCamera) {
      const { x, z } = LAYOUT.checkoutZone;
      this.checkoutMarker = tag('Caja', 1.65, 0.5, PALETTE.accent, PALETTE.dark);
      this.checkoutMarker.position.set(x, 1.6, z);
      this.checkoutMarker.visible = false;
      this.scene.add(this.checkoutMarker);
    }
    this.addLights();
    if (debug) {
      const spots = this.slots.map((s) => this.tagSpot(s));
      this.scene.add(buildDebugOverlay(this.getInteractionZones(), spots));
    }
    this.camera.zoom = ZOOM.initial;
    this.placeCamera();
  }

  mount(el: HTMLElement): void {
    if (this.disposed) throw new Error('El entorno ya fue liberado');
    if (this.renderer) throw new Error('El entorno ya está montado');
    const renderer = new THREE.WebGLRenderer({ antialias: !this.lowFx });
    renderer.setPixelRatio(this.lowFx ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = !this.lowFx;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = renderer;
    el.prepend(renderer.domElement);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(el);
    this.resize();
    if (!this.fixedCamera) this.attachOrbitControls(renderer);
    this.timer.connect(document);
    renderer.setAnimationLoop(this.frame);
  }

  private attachOrbitControls(renderer: THREE.WebGLRenderer): void {
    const controls = new OrbitControls(this.camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enableRotate = true;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.zoomSpeed = 1.25;
    controls.rotateSpeed = 0.75;
    controls.panSpeed = 0.85;
    controls.minZoom = ZOOM.min;
    controls.maxZoom = ZOOM.max;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;
    controls.target.copy(this.focus);
    controls.addEventListener('start', this.onControlStart);
    controls.update();
    this.controls = controls;
    renderer.domElement.addEventListener('dblclick', this.onDoubleClick);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.frameListeners.clear();
    this.observer?.disconnect();
    this.timer.dispose();
    if (this.controls) {
      this.controls.removeEventListener('start', this.onControlStart);
      this.controls.dispose();
      this.controls = undefined;
    }
    if (this.renderer) {
      this.renderer.setAnimationLoop(null);
      this.renderer.domElement.removeEventListener('dblclick', this.onDoubleClick);
      this.renderer.domElement.remove();
      this.renderer.dispose();
      this.renderer = undefined;
    }
    this.scene.traverse((object) => {
      if (object instanceof THREE.DirectionalLight) object.dispose();
      if (object instanceof THREE.Sprite) {
        object.material.map?.dispose();
        object.material.dispose();
      }
      if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as THREE.Material[]) {
        if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose();
        material.dispose();
      }
    });
    this.scene.clear();
  }

  setObservedCount(sku: string, n: number): void {
    const slot = this.findSlot(sku);
    if (!slot || !Number.isFinite(n)) {
      console.warn(`setObservedCount ignorado: sku=${sku}, n=${n}`);
      return;
    }
    slot.units.count = clampUnits(n);
  }

  setBayStatus(sku: string, status: BayStatus): void {
    const slot = this.findSlot(sku);
    if (!slot) {
      console.warn(`setBayStatus ignorado: sku=${sku}`);
      return;
    }
    slot.status.visible = true;
    slot.statusMaterial.color.set(PALETTE.status[status]);
  }

  setBayLabel(sku: string, text: string | null): void {
    const slot = this.findSlot(sku);
    if (!slot) {
      console.warn(`setBayLabel ignorado: sku=${sku}`);
      return;
    }
    const label = text === null ? null : `${slot.product.nombreCorto} · ${text}`;
    if ((slot.tag?.name ?? null) === label) return;
    if (slot.tag) {
      slot.tag.material.map?.dispose();
      slot.tag.material.dispose();
      this.scene.remove(slot.tag);
      slot.tag = undefined;
    }
    if (label === null) return;
    slot.tag = tag(label, TAG.width, TAG.height, PALETTE.reserved, '#FFFFFF');
    const spot = this.tagSpot(slot);
    slot.tag.position.set(spot.x, spot.y, spot.z);
    this.scene.add(slot.tag);
  }

  setHighlightedBay(sku: string | null): void {
    for (const slot of this.slots) {
      const active = slot.product.sku === sku;
      slot.outline.visible = active;
      slot.material.emissive.set(active ? '#4A3500' : '#000000');
    }
  }

  setCheckoutHighlighted(highlighted: boolean): void {
    if (this.checkoutMarker) this.checkoutMarker.visible = highlighted;
  }

  getAnchors(): Record<string, Vec3> {
    return Object.fromEntries(this.slots.map((s) => [s.product.sku, { ...s.anchor }]));
  }

  getCollisionBoxes(): AABB[] {
    return this.colliders.map((c) => ({ ...c }));
  }

  getInteractionZones(): InteractionZone[] {
    const { z, depth, slotWidth } = LAYOUT.mainShelf;
    const frontZ = z + depth / 2;
    const bays = this.slots.map((s): InteractionZone => ({
      kind: 'bay',
      sku: s.product.sku,
      area: aabb(s.anchor.x, frontZ + BAY_ZONE_DEPTH / 2, slotWidth, BAY_ZONE_DEPTH),
      labelAnchor: { ...s.anchor, y: s.anchor.y + BAY_LABEL_LIFT },
    }));
    const zone = LAYOUT.checkoutZone;
    const area = aabb(zone.x, zone.z, zone.width, zone.depth);
    return [...bays, { kind: 'checkout', area, labelAnchor: { ...LAYOUT.checkoutLabel } }];
  }

  getSpawnPoint(): Vec3 {
    return { x: LAYOUT.spawnPoint.x, y: 0, z: LAYOUT.spawnPoint.z };
  }

  getFloorPlane(): FloorPlane {
    return {
      plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      bounds: aabb(0, 0, LAYOUT.width, LAYOUT.depth),
    };
  }

  getCamera(): THREE.OrthographicCamera {
    return this.camera;
  }

  getDomElement(): HTMLCanvasElement | null {
    return this.renderer?.domElement ?? null;
  }

  addToScene(object: THREE.Object3D): () => void {
    this.scene.add(object);
    return () => this.scene.remove(object);
  }

  onFrame(cb: (dt: number) => void): () => void {
    this.frameListeners.add(cb);
    return () => this.frameListeners.delete(cb);
  }

  setCameraTarget(target: Vec3 | null): void {
    if (this.fixedCamera) return;
    this.target = target;
    this.autoFocusActive = target !== null;
  }

  setViewInsets(right: number, bottom: number): void {
    this.insets = { right, bottom };
    this.resize();
  }

  private tagSpot({ anchor }: Slot): Vec3 {
    const frontZ = anchor.z + LAYOUT.mainShelf.depth / 2;
    return { x: anchor.x + TAG.towardCamera, y: TAG.lift, z: frontZ + TAG.towardCamera };
  }

  private findSlot(sku: string): Slot | undefined {
    return this.slots.find((s) => s.product.sku === sku);
  }

  private addLights(): void {
    this.scene.add(new THREE.HemisphereLight('#F4F8FF', '#8F8A80', 1.75));
    const sun = new THREE.DirectionalLight('#FFE9C4', 1.9);
    sun.position.set(4, 13, 10);
    sun.castShadow = !this.lowFx;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
    const c = sun.shadow.camera;
    c.left = c.bottom = -16;
    c.right = c.top = 16;
    c.near = 4;
    c.far = 38;
    const fill = new THREE.DirectionalLight('#CFE0FF', 0.4);
    fill.position.set(10, 6, -3);
    this.scene.add(sun, fill);
  }

  private resize(): void {
    const el = this.renderer?.domElement.parentElement;
    if (!this.renderer || !el || el.clientWidth === 0 || el.clientHeight === 0) return;
    const { clientWidth: width, clientHeight: height } = el;
    this.renderer.setSize(width, height);
    const { right, bottom } = this.insets;
    const freeWidth = Math.max(1, width - right);
    const freeHeight = Math.max(1, height - bottom);
    const frameHeight = this.fixedCamera ? 11.0 : 10.2;
    const frameWidth = this.fixedCamera ? 15.2 : 14.4;
    const half = Math.max((frameHeight * height) / freeHeight, (frameWidth * height) / freeWidth);
    const aspect = width / height;
    Object.assign(this.camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    this.camera.setViewOffset(width, height, right / 2, bottom / 2, width, height);
  }

  private placeCamera(): void {
    this.camera.position
      .set(
        Math.cos(ELEVATION) * Math.sin(AZIMUTH),
        Math.sin(ELEVATION),
        Math.cos(ELEVATION) * Math.cos(AZIMUTH),
      )
      .multiplyScalar(30)
      .add(this.focus);
    this.camera.lookAt(this.focus);
    this.camera.updateMatrixWorld();
  }

  private updateCamera(dt: number): void {
    if (!this.controls) return;
    if (this.autoFocusActive && this.target !== null) {
      const alpha = 1 - Math.exp(-6 * dt);
      const desiredX = this.target.x;
      const desiredY = 0.6;
      const desiredZ = this.target.z;
      const dx = desiredX - this.controls.target.x;
      const dy = desiredY - this.controls.target.y;
      const dz = desiredZ - this.controls.target.z;
      const stepX = dx * alpha;
      const stepY = dy * alpha;
      const stepZ = dz * alpha;
      this.controls.target.x += stepX;
      this.controls.target.y += stepY;
      this.controls.target.z += stepZ;
      this.camera.position.x += stepX;
      this.camera.position.y += stepY;
      this.camera.position.z += stepZ;
      if (Math.hypot(dx, dy, dz) < 0.03) {
        this.autoFocusActive = false;
      }
    }
    this.controls.update();
  }

  private readonly frame = (time: number): void => {
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    this.frameListeners.forEach((cb) => cb(dt));
    this.updateCamera(dt);
    this.renderer?.render(this.scene, this.camera);
  };

  private readonly onControlStart = (): void => {
    this.autoFocusActive = false;
  };

  private readonly onDoubleClick = (): void => {
    this.autoFocusActive = false;
    this.target = null;
    this.focus.set(0, 0.6, 0);
    this.camera.zoom = ZOOM.initial;
    this.camera.updateProjectionMatrix();
    this.placeCamera();
    if (this.controls) {
      this.controls.target.copy(this.focus);
      this.controls.update();
    }
  };
}
