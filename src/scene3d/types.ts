import type * as THREE from 'three';
import type { components } from '../gen/openapi';

export type Shape = 'caja-alta' | 'caja-ancha' | 'cilindro';

export type EnvironmentProduct = {
  sku: string;
  nombreCorto: string;
  color: string;
  acento: string;
  forma: Shape;
  tamano: { ancho: number; alto: number; fondo: number };
};

export type Quantities = Readonly<Record<string, number>>;

export const MAX_UNITS = 10;

export type BayStatus = 'ok' | 'low' | 'empty' | 'review';

export type Vec3 = components['schemas']['Vec3'];

export type AABB = { minX: number; maxX: number; minZ: number; maxZ: number };

export type InteractionZone =
  | { kind: 'bay'; sku: string; area: AABB; labelAnchor: Vec3 }
  | { kind: 'checkout'; area: AABB; labelAnchor: Vec3 };

export type FloorPlane = { plane: THREE.Plane; bounds: AABB };

export type EnvironmentOptions = {
  catalog: readonly EnvironmentProduct[];
  quantities: Quantities;
  storeName: string;
  lowFx?: boolean;
  debug?: boolean;
  fixedCamera?: boolean;
};

export type EnvironmentHandle = {
  mount(el: HTMLElement): void;
  dispose(): void;
  setObservedCount(sku: string, n: number): void;
  setBayStatus(sku: string, status: BayStatus): void;
  getAnchors(): Record<string, Vec3>;
  getCollisionBoxes(): AABB[];
  getInteractionZones(): InteractionZone[];
  getSpawnPoint(): Vec3;
  getFloorPlane(): FloorPlane;
  getCamera(): THREE.OrthographicCamera;
  getDomElement(): HTMLCanvasElement | null;
  addToScene(object: THREE.Object3D): () => void;
  onFrame(cb: (dt: number) => void): () => void;
  setCameraTarget(target: Vec3 | null): void;
  setBayLabel(sku: string, text: string | null): void;
  setHighlightedBay(sku: string | null): void;
  setCheckoutHighlighted(highlighted: boolean): void;
  setViewInsets(right: number, bottom: number): void;
};
