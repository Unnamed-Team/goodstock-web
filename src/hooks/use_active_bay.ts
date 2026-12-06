import { useMemo } from "react";
import { parseAisle } from "../lib/format_aisle";
import { useGoodStockStore } from "../lib/ws_store";
import type {
  BayAnchor,
  CameraAnchor,
  ProductSpec,
  SkuInventoryState,
} from "../services/api_client";

export type BaySkuEntry = {
  skuId: string;
  bayId: string;
  sectionLabel: string | null;
  product: ProductSpec | null;
  inventory: SkuInventoryState | null;
};

export type AisleGroup = {
  aisleKey: string;
  displayNumber: number;
  aisleTitle: string;
  sections: string[];
  bays: BayAnchor[];
  skuIds: string[];
};

type UseActiveBayResult = {
  activeBay: BayAnchor | null;
  activeCamera: CameraAnchor | null;
  activeBaySkus: BaySkuEntry[];
  aisleGroups: AisleGroup[];
  activeAisleGroup: AisleGroup | null;
  activeAisleSkus: BaySkuEntry[];
};

export function useActiveBay(manualCameraId: string | null): UseActiveBayResult {
  const anchors = useGoodStockStore((state) => state.anchors);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);
  const tasks = useGoodStockStore((state) => state.tasks);
  const selectedTaskId = useGoodStockStore((state) => state.selectedTaskId);
  const selectedBayId = useGoodStockStore((state) => state.selectedBayId);

  const selectedTask = useMemo(
    () => tasks.find((task) => task.task_id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  );

  const activeBayId =
    selectedTask?.bay_id ?? selectedBayId ?? anchors?.bays[0]?.bay_id ?? null;

  const activeBay = useMemo((): BayAnchor | null => {
    if (anchors === null || activeBayId === null) {
      return null;
    }
    return anchors.bays.find((bay) => bay.bay_id === activeBayId) ?? null;
  }, [anchors, activeBayId]);

  const aisleGroups = useMemo((): AisleGroup[] => {
    if (anchors === null) {
      return [];
    }
    const map = new Map<string, AisleGroup>();
    const order: string[] = [];
    for (const bay of anchors.bays) {
      const parsed = parseAisle(bay.aisle);
      const existing = map.get(parsed.aisleKey);
      if (existing !== undefined) {
        existing.bays.push(bay);
        if (parsed.section !== null && !existing.sections.includes(parsed.section)) {
          existing.sections.push(parsed.section);
        }
        for (const skuId of bay.sku_ids) {
          if (!existing.skuIds.includes(skuId)) {
            existing.skuIds.push(skuId);
          }
        }
      } else {
        order.push(parsed.aisleKey);
        map.set(parsed.aisleKey, {
          aisleKey: parsed.aisleKey,
          displayNumber: parsed.aisleNumber ?? order.length,
          aisleTitle: parsed.aisleTitle,
          sections: parsed.section !== null ? [parsed.section] : [],
          bays: [bay],
          skuIds: [...bay.sku_ids],
        });
      }
    }
    return order
      .map((key) => map.get(key))
      .filter((group): group is AisleGroup => group !== undefined)
      .sort((a, b) => a.displayNumber - b.displayNumber);
  }, [anchors]);

  const activeAisleGroup = useMemo((): AisleGroup | null => {
    if (activeBay === null) {
      return aisleGroups[0] ?? null;
    }
    const parsed = parseAisle(activeBay.aisle);
    return aisleGroups.find((group) => group.aisleKey === parsed.aisleKey) ?? aisleGroups[0] ?? null;
  }, [activeBay, aisleGroups]);

  const activeCamera = useMemo((): CameraAnchor | null => {
    if (anchors === null) {
      return null;
    }
    if (manualCameraId !== null) {
      const manual = anchors.cameras.find((cam) => cam.camera_id === manualCameraId);
      if (manual !== undefined) {
        return manual;
      }
    }
    if (activeBay !== null) {
      const matched = anchors.cameras.find(
        (camera) => camera.camera_id === activeBay.camera_id,
      );
      if (matched !== undefined) {
        return matched;
      }
    }
    return anchors.cameras[0] ?? null;
  }, [anchors, activeBay, manualCameraId]);

  const activeBaySkus = useMemo((): BaySkuEntry[] => {
    if (activeBay === null) {
      return [];
    }
    const parsed = parseAisle(activeBay.aisle);
    return activeBay.sku_ids
      .map(
        (skuId): BaySkuEntry => ({
          skuId,
          bayId: activeBay.bay_id,
          sectionLabel: parsed.section,
          product: productsBySku[skuId] ?? null,
          inventory: inventoryBySku[skuId] ?? null,
        }),
      )
      .sort((a, b) => {
        const aMissing =
          (a.product?.shelf_capacity ?? 0) - (a.inventory?.observed_shelf_stock ?? 0);
        const bMissing =
          (b.product?.shelf_capacity ?? 0) - (b.inventory?.observed_shelf_stock ?? 0);
        return bMissing - aMissing;
      });
  }, [activeBay, inventoryBySku, productsBySku]);

  const activeAisleSkus = useMemo((): BaySkuEntry[] => {
    if (activeAisleGroup === null) {
      return [];
    }
    const seen = new Set<string>();
    const entries: BaySkuEntry[] = [];
    for (const bay of activeAisleGroup.bays) {
      const parsed = parseAisle(bay.aisle);
      for (const skuId of bay.sku_ids) {
        if (seen.has(skuId)) {
          continue;
        }
        seen.add(skuId);
        entries.push({
          skuId,
          bayId: bay.bay_id,
          sectionLabel: parsed.section,
          product: productsBySku[skuId] ?? null,
          inventory: inventoryBySku[skuId] ?? null,
        });
      }
    }
    return entries.sort((a, b) => {
      const aMissing =
        (a.product?.shelf_capacity ?? 0) - (a.inventory?.observed_shelf_stock ?? 0);
      const bMissing =
        (b.product?.shelf_capacity ?? 0) - (b.inventory?.observed_shelf_stock ?? 0);
      return bMissing - aMissing;
    });
  }, [activeAisleGroup, inventoryBySku, productsBySku]);

  return {
    activeBay,
    activeCamera,
    activeBaySkus,
    aisleGroups,
    activeAisleGroup,
    activeAisleSkus,
  };
}
