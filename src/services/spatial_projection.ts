import type { EnvironmentProduct } from "../../prototypes/environment-3d/src/environment";
import type {
  ProductSpec,
  RestockTask,
  SkuInventoryState,
  StoreAnchorsContract,
  Vec3,
} from "../gen/contracts";

export type ProjectedPoint = {
  x: number;
  y: number;
};

export type SceneBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type BayHealth = "critical" | "warn" | "healthy";

export type BayMappingEntry = {
  bayId: string;
  product: ProductSpec;
  environmentProduct: EnvironmentProduct;
};

type CategoryVisualPreset = {
  color: string;
  acento: string;
  forma: EnvironmentProduct["forma"];
  tamano: {
    ancho: number;
    alto: number;
    fondo: number;
  };
};

export const FLOORPLAN_WIDTH = 640;
export const FLOORPLAN_HEIGHT = 360;
const FLOORPLAN_PAD_X = 48;
const FLOORPLAN_PAD_Y = 44;
const MAX_DISPLAY_UNITS = 10;
const MAX_BAYS = 6;

const CATEGORY_PRESETS: Record<string, CategoryVisualPreset> = {
  panaderia: {
    color: "#D9923B",
    acento: "#7C4A12",
    forma: "caja-ancha",
    tamano: { ancho: 0.34, alto: 0.24, fondo: 0.22 },
  },
  cecinas: {
    color: "#D95D4B",
    acento: "#7D2418",
    forma: "caja-ancha",
    tamano: { ancho: 0.32, alto: 0.22, fondo: 0.2 },
  },
  verduras: {
    color: "#4B9B54",
    acento: "#1F5626",
    forma: "caja-ancha",
    tamano: { ancho: 0.32, alto: 0.22, fondo: 0.22 },
  },
  despensa: {
    color: "#2E6FD1",
    acento: "#173D7A",
    forma: "caja-alta",
    tamano: { ancho: 0.24, alto: 0.36, fondo: 0.2 },
  },
  lacteos: {
    color: "#4FA8E8",
    acento: "#1A5F94",
    forma: "caja-alta",
    tamano: { ancho: 0.22, alto: 0.38, fondo: 0.18 },
  },
  bebidas: {
    color: "#C93543",
    acento: "#6F141D",
    forma: "cilindro",
    tamano: { ancho: 0.2, alto: 0.38, fondo: 0.2 },
  },
};

const DEFAULT_PRESET: CategoryVisualPreset = {
  color: "#5C7C99",
  acento: "#263B50",
  forma: "caja-alta",
  tamano: { ancho: 0.24, alto: 0.32, fondo: 0.2 },
};

function normalizeCategoryKey(category: string): string {
  return category
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function buildShortName(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => word.length > 0);
  if (words.length === 0) {
    return "Producto";
  }
  const compact = words.slice(0, 2).join(" ");
  return compact.length > 16 ? compact.slice(0, 16) : compact;
}

export function scaleShelfUnits(observedStock: number, shelfCapacity: number): number {
  if (observedStock <= 0) {
    return 0;
  }
  const safeCapacity = Math.max(1, shelfCapacity);
  const ratio = observedStock / safeCapacity;
  return Math.max(1, Math.min(MAX_DISPLAY_UNITS, Math.round(ratio * MAX_DISPLAY_UNITS)));
}

export function selectRepresentativeBays(products: ProductSpec[]): BayMappingEntry[] {
  const byBay = new Map<string, ProductSpec>();
  for (const product of products) {
    const existing = byBay.get(product.bay_id);
    if (existing === undefined || product.hourly_velocity > existing.hourly_velocity) {
      byBay.set(product.bay_id, product);
    }
  }

  const ordered = Array.from(byBay.entries())
    .sort(([bayA], [bayB]) => bayA.localeCompare(bayB))
    .slice(0, MAX_BAYS);

  return ordered.map(([bayId, product]): BayMappingEntry => {
    const preset = CATEGORY_PRESETS[normalizeCategoryKey(product.category)] ?? DEFAULT_PRESET;
    const environmentProduct: EnvironmentProduct = {
      sku: product.sku_id,
      nombreCorto: buildShortName(product.name),
      color: preset.color,
      acento: preset.acento,
      forma: preset.forma,
      tamano: preset.tamano,
    };
    return { bayId, product, environmentProduct };
  });
}

export function projectVec3(point: Vec3, bounds: SceneBounds): ProjectedPoint {
  const spanX = Math.max(1, bounds.maxX - bounds.minX);
  const spanZ = Math.max(1, bounds.maxZ - bounds.minZ);
  const usableW = FLOORPLAN_WIDTH - FLOORPLAN_PAD_X * 2;
  const usableH = FLOORPLAN_HEIGHT - FLOORPLAN_PAD_Y * 2;
  const nx = (point.x - bounds.minX) / spanX;
  const nz = (point.z - bounds.minZ) / spanZ;
  return {
    x: FLOORPLAN_PAD_X + nx * usableW,
    y: FLOORPLAN_PAD_Y + nz * usableH,
  };
}

export function computeSceneBounds(anchors: StoreAnchorsContract): SceneBounds {
  const xs: number[] = [anchors.backroom_origin.x];
  const zs: number[] = [anchors.backroom_origin.z];
  for (const bay of anchors.bays) {
    xs.push(bay.bounds_min.x, bay.bounds_max.x);
    zs.push(bay.bounds_min.z, bay.bounds_max.z);
    for (const wp of bay.route_waypoints) {
      xs.push(wp.x);
      zs.push(wp.z);
    }
  }
  for (const cam of anchors.cameras) {
    xs.push(cam.position.x);
    zs.push(cam.position.z);
  }
  return {
    minX: Math.min(...xs) - 1.5,
    maxX: Math.max(...xs) + 1.5,
    minZ: Math.min(...zs) - 1.5,
    maxZ: Math.max(...zs) + 1.5,
  };
}

export function computeBayHealthMap(
  anchors: StoreAnchorsContract,
  inventoryBySku: Record<string, SkuInventoryState>,
  tasks: RestockTask[],
): Record<string, BayHealth> {
  const result: Record<string, BayHealth> = {};
  for (const bay of anchors.bays) {
    let health: BayHealth = "healthy";
    for (const skuId of bay.sku_ids) {
      const task = tasks.find((item) => item.sku_id === skuId);
      const inv = inventoryBySku[skuId];
      if (
        task?.urgency === "CRITICAL" ||
        (inv !== undefined && (inv.observed_shelf_stock <= 2 || inv.stockout_probability >= 0.75))
      ) {
        health = "critical";
        break;
      }
      if (
        task?.urgency === "HIGH" ||
        task?.urgency === "MEDIUM" ||
        (inv !== undefined && inv.stockout_probability >= 0.35)
      ) {
        health = "warn";
      }
    }
    result[bay.bay_id] = health;
  }
  return result;
}

export function cleanCameraLabel(label: string): string {
  return label.replace(/^CCTV\s*/i, "").trim();
}
