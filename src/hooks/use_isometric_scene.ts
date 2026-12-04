import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { createEnvironment } from "../scene3d";
import type {
  BayStatus,
  EnvironmentHandle,
  EnvironmentProduct,
} from "../scene3d";
import type { AssignmentStatus } from "../services/api_client";
import { useGoodStockStore } from "../lib/ws_store";
import { scaleShelfUnits, selectRepresentativeBays } from "../services/spatial_projection";
import type { BayMappingEntry } from "../services/spatial_projection";
import { StoreActorsManager } from "../services/store_actors";

type UseIsometricSceneResult = {
  containerRef: RefObject<HTMLDivElement | null>;
  webglError: string | null;
  hasBays: boolean;
};

const CLICK_DRAG_THRESHOLD_PX = 6;
const PICK_RADIUS_M = 1.6;

export function useIsometricScene(): UseIsometricSceneResult {
  const products = useGoodStockStore((state) => state.products);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);
  const tasks = useGoodStockStore((state) => state.tasks);
  const alerts = useGoodStockStore((state) => state.alerts);
  const activeCarts = useGoodStockStore((state) => state.activeCarts);
  const misplacedItems = useGoodStockStore((state) => state.misplacedItems);
  const selectedTaskId = useGoodStockStore((state) => state.selectedTaskId);
  const selectedBayId = useGoodStockStore((state) => state.selectedBayId);
  const lastShelfDrop = useGoodStockStore((state) => state.lastShelfDrop);
  const shoppersActive = useGoodStockStore((state) =>
    state.scenarioId === "sim_lider" &&
    state.settings?.scenario_id === "sim_lider" &&
    state.settings.shopper_sim_enabled,
  );
  const selectBay = useGoodStockStore((state) => state.selectBay);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const environmentRef = useRef<EnvironmentHandle | null>(null);
  const actorsRef = useRef<StoreActorsManager | null>(null);
  const lastDropSeqRef = useRef<number>(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  const representativeBays = useMemo(
    (): BayMappingEntry[] => selectRepresentativeBays(products),
    [products],
  );

  const bayIdToRepSku = useMemo((): Map<string, string> => {
    const map = new Map<string, string>();
    for (const entry of representativeBays) {
      map.set(entry.bayId, entry.product.sku_id);
    }
    return map;
  }, [representativeBays]);

  const skuToRepSku = useMemo((): Map<string, string> => {
    const map = new Map<string, string>();
    for (const product of products) {
      const rep = bayIdToRepSku.get(product.bay_id);
      if (rep !== undefined) {
        map.set(product.sku_id, rep);
      }
    }
    return map;
  }, [bayIdToRepSku, products]);

  const skuColorBySku = useMemo((): Map<string, string> => {
    const colorByBay = new Map<string, string>();
    for (const entry of representativeBays) {
      colorByBay.set(entry.bayId, entry.environmentProduct.color);
    }
    const map = new Map<string, string>();
    for (const product of products) {
      const color = colorByBay.get(product.bay_id);
      if (color !== undefined) {
        map.set(product.sku_id, color);
      }
    }
    return map;
  }, [products, representativeBays]);

  const catalogSignature = useMemo(
    (): string => representativeBays.map((entry) => entry.product.sku_id).join("|"),
    [representativeBays],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || representativeBays.length === 0) {
      return;
    }

    const catalog: EnvironmentProduct[] = representativeBays.map(
      (entry) => entry.environmentProduct,
    );
    const skuToBayId = new Map<string, string>();
    const initialQuantities: Record<string, number> = {};
    const currentInventory = useGoodStockStore.getState().inventoryBySku;

    for (const entry of representativeBays) {
      skuToBayId.set(entry.product.sku_id, entry.bayId);
      const state = currentInventory[entry.product.sku_id];
      const observed = state?.observed_shelf_stock ?? entry.product.initial_stock;
      initialQuantities[entry.product.sku_id] = scaleShelfUnits(
        observed,
        entry.product.shelf_capacity,
      );
    }

    let handle: EnvironmentHandle | null = null;
    let actors: StoreActorsManager | null = null;
    let domElement: HTMLCanvasElement | null = null;
    let pointerDownPos: { x: number; y: number } | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const floorHit = new THREE.Vector3();

    const handlePointerDown = (event: PointerEvent): void => {
      if (event.button !== 0) {
        pointerDownPos = null;
        return;
      }
      pointerDownPos = { x: event.clientX, y: event.clientY };
    };

    const handlePointerUp = (event: PointerEvent): void => {
      if (pointerDownPos === null || handle === null || domElement === null) {
        return;
      }
      const moved = Math.hypot(
        event.clientX - pointerDownPos.x,
        event.clientY - pointerDownPos.y,
      );
      pointerDownPos = null;
      if (moved > CLICK_DRAG_THRESHOLD_PX) {
        return;
      }

      const rect = domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, handle.getCamera());

      const floor = handle.getFloorPlane();
      if (raycaster.ray.intersectPlane(floor.plane, floorHit) === null) {
        return;
      }

      const anchors = handle.getAnchors();
      let closestSku: string | null = null;
      let closestDist = PICK_RADIUS_M;
      for (const [sku, anchor] of Object.entries(anchors)) {
        const dist = Math.hypot(floorHit.x - anchor.x, floorHit.z - anchor.z);
        if (dist < closestDist) {
          closestDist = dist;
          closestSku = sku;
        }
      }
      if (closestSku !== null) {
        const bayId = skuToBayId.get(closestSku);
        if (bayId !== undefined) {
          selectBay(bayId);
        }
      }
    };

    try {
      handle = createEnvironment({
        catalog,
        quantities: initialQuantities,
        storeName: "Tienda",
      });
      handle.mount(container);
      actors = new StoreActorsManager(handle);
      environmentRef.current = handle;
      actorsRef.current = actors;
      domElement = handle.getDomElement();
      if (domElement !== null) {
        domElement.addEventListener("pointerdown", handlePointerDown);
        domElement.addEventListener("pointerup", handlePointerUp);
      }
      setWebglError(null);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "No fue posible inicializar el contexto WebGL.";
      setWebglError(message);
      environmentRef.current = null;
      actorsRef.current = null;
    }

    return (): void => {
      if (domElement !== null) {
        domElement.removeEventListener("pointerdown", handlePointerDown);
        domElement.removeEventListener("pointerup", handlePointerUp);
      }
      if (actors !== null) {
        actors.dispose();
      }
      if (handle !== null) {
        handle.dispose();
      }
      if (environmentRef.current === handle) {
        environmentRef.current = null;
      }
      if (actorsRef.current === actors) {
        actorsRef.current = null;
      }
    };
  }, [catalogSignature, representativeBays, selectBay]);

  useEffect(() => {
    const handle = environmentRef.current;
    if (handle === null || representativeBays.length === 0) {
      return;
    }

    const pendingAlertSkus = new Set<string>();
    const pendingAlertBays = new Set<string>();
    for (const alert of alerts) {
      if (alert.status === "PENDING_REVIEW") {
        pendingAlertSkus.add(alert.sku_id);
        pendingAlertBays.add(alert.bay_id);
      }
    }

    for (const entry of representativeBays) {
      const sku = entry.product.sku_id;
      const state = inventoryBySku[sku];
      if (state === undefined) {
        continue;
      }

      const scaledUnits = scaleShelfUnits(
        state.observed_shelf_stock,
        entry.product.shelf_capacity,
      );
      handle.setObservedCount(sku, scaledUnits);

      const hasPendingAlert =
        pendingAlertSkus.has(sku) || pendingAlertBays.has(entry.bayId);
      let status: BayStatus = "ok";
      if (hasPendingAlert) {
        status = "review";
      } else if (state.observed_shelf_stock <= 2 || state.stockout_probability >= 0.75) {
        status = "empty";
      } else if (
        state.stockout_probability >= 0.35 ||
        state.observed_shelf_stock <= Math.ceil(entry.product.shelf_capacity * 0.35)
      ) {
        status = "low";
      }
      handle.setBayStatus(sku, status);
      handle.setBayLabel(sku, `${state.observed_shelf_stock} en góndola`);
    }

    const selectedTask =
      selectedTaskId !== null
        ? (tasks.find((task) => task.task_id === selectedTaskId) ?? null)
        : null;
    const activeBayId = selectedTask?.bay_id ?? selectedBayId;

    let activeSku: string | null = null;
    if (selectedTask !== null) {
      const exactMatch = representativeBays.find(
        (entry) => entry.product.sku_id === selectedTask.sku_id,
      );
      if (exactMatch !== undefined) {
        activeSku = exactMatch.product.sku_id;
      }
    }
    if (activeSku === null && activeBayId !== null) {
      const bayMatch = representativeBays.find((entry) => entry.bayId === activeBayId);
      if (bayMatch !== undefined) {
        activeSku = bayMatch.product.sku_id;
      }
    }

    handle.setHighlightedBay(activeSku);
    const anchors = handle.getAnchors();
    handle.setCameraTarget(activeSku !== null ? (anchors[activeSku] ?? null) : null);

    const actors = actorsRef.current;
    if (actors !== null) {
      actors.setShoppersActive(shoppersActive);
      const dispatchesByRepSku = new Map<string, AssignmentStatus>();
      for (const task of tasks) {
        if (task.assignment_status === "IDLE") {
          continue;
        }
        const repSku = bayIdToRepSku.get(task.bay_id);
        if (repSku === undefined) {
          continue;
        }
        const prev = dispatchesByRepSku.get(repSku);
        if (prev !== "RESTOCKING") {
          dispatchesByRepSku.set(repSku, task.assignment_status);
        }
      }
      actors.syncDispatchedTasks(
        Array.from(dispatchesByRepSku.entries()).map(([skuId, status]) => ({
          skuId,
          status,
        })),
        anchors,
      );
      actors.syncActiveCarts(activeCarts, anchors, skuToRepSku, skuColorBySku);
      actors.syncMisplacedItems(misplacedItems, anchors, bayIdToRepSku, skuColorBySku);

      if (lastShelfDrop !== null && lastShelfDrop.seq > lastDropSeqRef.current) {
        lastDropSeqRef.current = lastShelfDrop.seq;
        const dropRepSku = bayIdToRepSku.get(lastShelfDrop.bayId);
        if (dropRepSku !== undefined) {
          actors.notifyShelfDrop(dropRepSku, anchors);
        }
      }
    }
  }, [
    activeCarts,
    alerts,
    bayIdToRepSku,
    inventoryBySku,
    lastShelfDrop,
    misplacedItems,
    shoppersActive,
    representativeBays,
    selectedBayId,
    selectedTaskId,
    skuColorBySku,
    skuToRepSku,
    tasks,
  ]);

  return {
    containerRef,
    webglError,
    hasBays: representativeBays.length > 0,
  };
}
