import { useMemo } from "react";
import type {
  BayAnchor,
  CameraAnchor,
  ProductSpec,
  SkuInventoryState,
} from "../services/api_client";
import { useGoodStockStore } from "../lib/ws_store";

export type BaySkuEntry = {
  skuId: string;
  product: ProductSpec | null;
  inventory: SkuInventoryState | null;
};

type UseActiveBayResult = {
  activeBay: BayAnchor | null;
  activeCamera: CameraAnchor | null;
  activeBaySkus: BaySkuEntry[];
  topDepletedSku: BaySkuEntry | null;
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
    return activeBay.sku_ids
      .map(
        (skuId): BaySkuEntry => ({
          skuId,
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

  const topDepletedSku = useMemo((): BaySkuEntry | null => {
    for (const entry of activeBaySkus) {
      if (
        entry.product !== null &&
        entry.inventory !== null &&
        entry.inventory.observed_shelf_stock < entry.product.shelf_capacity
      ) {
        return entry;
      }
    }
    return null;
  }, [activeBaySkus]);

  return { activeBay, activeCamera, activeBaySkus, topDepletedSku };
}
