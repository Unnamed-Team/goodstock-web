import { useCallback } from "react";
import type { ReactElement } from "react";
import { MapPin } from "lucide-react";
import { useActiveBay } from "../../hooks/use_active_bay";
import { useGoodStockStore } from "../../lib/ws_store";
import { useOpsUiStore } from "../../stores/ops_ui_store";
import { CamerasGalleryPanel } from "./cameras_gallery_panel";
import { FloorplanSvgMap } from "./floorplan_svg_map";
import { IsometricStoreCanvas } from "./isometric_store_canvas";
import { SelectedBaySummary } from "./selected_bay_summary";
import { SpatialTabs } from "./spatial_tabs";

export function SpatialTelemetryPanel(): ReactElement {
  const spatialTab = useOpsUiStore((state) => state.spatialTab);
  const manualCameraId = useOpsUiStore((state) => state.manualCameraId);
  const setSpatialTab = useOpsUiStore((state) => state.setSpatialTab);
  const selectCamera = useOpsUiStore((state) => state.selectCamera);

  const anchors = useGoodStockStore((state) => state.anchors);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);
  const tasks = useGoodStockStore((state) => state.tasks);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const selectBay = useGoodStockStore((state) => state.selectBay);
  const dispatchRestock = useGoodStockStore((state) => state.dispatchRestock);
  const cancelDispatch = useGoodStockStore((state) => state.cancelDispatch);

  const { activeBay, activeCamera, activeBaySkus, topDepletedSku } = useActiveBay(
    manualCameraId,
  );

  const handleSelectCamera = useCallback(
    (cameraId: string): void => {
      selectCamera(cameraId);
      if (anchors !== null) {
        const bay = anchors.bays.find((item) => item.camera_id === cameraId);
        if (bay !== undefined) {
          selectBay(bay.bay_id);
        }
      }
    },
    [anchors, selectBay, selectCamera],
  );

  if (anchors === null) {
    return (
      <section
        aria-label="Mapa de sala"
        className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4"
      >
        <h2 className="text-base font-semibold text-[var(--ink-primary)]">Mapa de sala</h2>
        <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] text-sm text-[var(--ink-secondary)]">
          Cargando mapa de la tienda...
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Mapa de sala"
      className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 lg:max-h-[calc(100dvh-5.75rem)] lg:overflow-y-auto"
    >
      <div className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--ink-primary)]">Mapa de sala</h2>
        <SpatialTabs activeTab={spatialTab} onChangeTab={setSpatialTab} />
      </div>

      <div
        role="tabpanel"
        aria-labelledby={`spatial-tab-${spatialTab}`}
        className="relative"
      >
        {activeBay !== null ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-950/85 px-2.5 py-1 text-xs font-semibold text-zinc-50 shadow-md backdrop-blur-md">
            <MapPin className="size-3.5 text-[var(--brand-green)]" />
            <span>{activeBay.aisle}</span>
          </div>
        ) : null}

        {spatialTab === "3d" ? <IsometricStoreCanvas /> : null}

        {spatialTab === "cameras" ? (
          <CamerasGalleryPanel
            cameras={anchors.cameras}
            activeCamera={activeCamera}
            onSelectCamera={handleSelectCamera}
          />
        ) : null}

        {spatialTab === "plan" ? (
          <FloorplanSvgMap
            anchors={anchors}
            activeBay={activeBay}
            inventoryBySku={inventoryBySku}
            tasks={tasks}
            onSelectBay={selectBay}
          />
        ) : null}
      </div>

      {activeBay !== null ? (
        <SelectedBaySummary
          bay={activeBay}
          skus={activeBaySkus}
          topDepletedSku={topDepletedSku}
          tasks={tasks}
          pendingAction={pendingAction}
          onDispatch={(skuId) => void dispatchRestock(skuId)}
          onCancelDispatch={(skuId) => void cancelDispatch(skuId)}
        />
      ) : null}
    </section>
  );
}
