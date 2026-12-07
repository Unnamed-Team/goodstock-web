import { useCallback, useMemo, type ReactElement } from "react";
import { MapPin } from "lucide-react";
import { useActiveBay, type AisleGroup } from "../../hooks/use_active_bay";
import { useOperatorAccess } from "../../hooks/use_operator_access";
import { formatAisle } from "../../lib/format_aisle";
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
  const { can } = useOperatorAccess();
  const canDispatchRestock = can("restock:dispatch");
  const {
    activeBay,
    activeCamera,
    aisleGroups,
    activeAisleGroup,
    activeAisleSkus,
  } = useActiveBay(manualCameraId);

  const criticalSkuSet = useMemo(() => {
    const set = new Set<string>();
    for (const task of tasks) {
      if (task.urgency === "CRITICAL") {
        set.add(task.sku_id);
      }
    }
    return set;
  }, [tasks]);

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

  const handleSelectAisle = useCallback(
    (group: AisleGroup): void => {
      const firstBay = group.bays[0];
      if (firstBay === undefined) {
        return;
      }
      selectBay(firstBay.bay_id);
      selectCamera(firstBay.camera_id);
    },
    [selectBay, selectCamera],
  );

  if (anchors === null) {
    return (
      <section
        aria-label="Mapa de sala"
        className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4"
      >
        <h2 className="text-lg font-bold">Mapa de sala</h2>
        <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] text-sm text-[var(--ink-secondary)]">
          Cargando el mapa. Si no aparece, vuelve a cargar la página.
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Mapa de sala"
      className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto"
    >
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">Mapa de sala</h2>
        <SpatialTabs activeTab={spatialTab} onChangeTab={setSpatialTab} />
      </div>

      <div
        role="tabpanel"
        aria-labelledby={`spatial-tab-${spatialTab}`}
        className="relative"
      >
        {activeBay !== null ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded bg-[var(--attention)] px-2.5 py-1 text-sm font-bold text-[var(--attention-ink)]">
            <MapPin aria-hidden="true" className="size-4" />
            <span>{formatAisle(activeBay.aisle)}</span>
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

      {aisleGroups.length > 0 ? (
        <nav aria-label="Pasillos" className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-xs font-semibold text-[var(--ink-muted)]">
            Pasillo
          </span>
          <div className="thin-x-scroll flex min-w-0 flex-1 items-center gap-1.5 pb-0.5">
            {aisleGroups.map((group) => {
              const isActive = activeAisleGroup?.aisleKey === group.aisleKey;
              const hasCritical = group.skuIds.some((skuId) => criticalSkuSet.has(skuId));
              const sectionsTitle =
                group.sections.length > 0
                  ? `${group.aisleTitle}: ${group.sections.join(", ")}`
                  : group.aisleTitle;
              return (
                <button
                  key={group.aisleKey}
                  type="button"
                  aria-label={sectionsTitle}
                  aria-current={isActive ? "true" : undefined}
                  title={sectionsTitle}
                  onClick={() => handleSelectAisle(group)}
                  className={`relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border text-sm font-bold tabular-nums transition-colors ${
                    isActive
                      ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--surface-panel)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {group.displayNumber}
                  {hasCritical ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 size-1.5 rounded-full bg-[var(--critical-solid)]"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}

      {activeAisleGroup !== null ? (
        <SelectedBaySummary
          aisleGroup={activeAisleGroup}
          skus={activeAisleSkus}
          tasks={tasks}
          pendingAction={pendingAction}
          canDispatch={canDispatchRestock}
          onDispatch={(skuId) => void dispatchRestock(skuId)}
          onCancelDispatch={(skuId) => void cancelDispatch(skuId)}
        />
      ) : null}
    </section>
  );
}
