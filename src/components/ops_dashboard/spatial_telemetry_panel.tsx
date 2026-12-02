import { useState } from "react";
import type { KeyboardEvent, ReactElement } from "react";
import {
  Box,
  Camera,
  CheckCircle2,
  Map as MapIcon,
  MapPin,
  PackageCheck,
  Radar,
  Route as RouteIcon,
} from "lucide-react";
import type {
  BayAnchor,
  CameraAnchor,
  RestockTask,
  SkuInventoryState,
  StoreAnchorsContract,
  Vec3,
} from "../../gen/contracts";
import { useGoodStockStore } from "../../lib/ws_store";
import { IsometricStoreCanvas } from "./isometric_store_canvas";

type SpatialViewMode = "3d" | "plan";

type BayHealth = "critical" | "warning" | "healthy";

type ProjectedPoint = {
  px: number;
  py: number;
};

type ProjectionTransform = {
  project: (point: Vec3) => ProjectedPoint;
  scale: number;
};

type BaySkuEntry = {
  skuId: string;
  name: string;
  inventory: SkuInventoryState | undefined;
  task: RestockTask | undefined;
  deficit: number;
};

const SVG_WIDTH = 680;
const SVG_HEIGHT = 380;
const SVG_PADDING = 44;

function computeProjection(anchors: StoreAnchorsContract): ProjectionTransform {
  const points: Vec3[] = [
    {
      x: anchors.backroom_origin.x,
      y: anchors.backroom_origin.y,
      z: anchors.backroom_origin.z,
    },
  ];

  for (const cam of anchors.cameras) {
    points.push(cam.position);
  }

  for (const bay of anchors.bays) {
    points.push(bay.bounds_min, bay.bounds_max, bay.camera_focus);
    for (const wp of bay.route_waypoints) {
      points.push(wp);
    }
  }

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;

  for (const pt of points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.z < minZ) minZ = pt.z;
    if (pt.z > maxZ) maxZ = pt.z;
  }

  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const usableW = SVG_WIDTH - SVG_PADDING * 2;
  const usableH = SVG_HEIGHT - SVG_PADDING * 2;
  const scale = Math.min(usableW / spanX, usableH / spanZ);
  const offsetX = SVG_PADDING + (usableW - spanX * scale) / 2;
  const offsetY = SVG_PADDING + (usableH - spanZ * scale) / 2;

  return {
    scale,
    project: (point: Vec3): ProjectedPoint => ({
      px: offsetX + (point.x - minX) * scale,
      py: offsetY + (point.z - minZ) * scale,
    }),
  };
}

function computeRouteLengthMeters(waypoints: Vec3[]): number {
  if (waypoints.length < 2) {
    return 0;
  }
  let total = 0;
  for (let i = 1; i < waypoints.length; i += 1) {
    const prev = waypoints[i - 1];
    const curr = waypoints[i];
    if (prev && curr) {
      const dx = curr.x - prev.x;
      const dz = curr.z - prev.z;
      total += Math.hypot(dx, dz);
    }
  }
  return total;
}

function resolveBayHealth(
  bay: BayAnchor,
  inventoryBySku: Record<string, SkuInventoryState>,
  tasks: RestockTask[],
): BayHealth {
  let hasWarning = false;

  for (const task of tasks) {
    if (task.bay_id !== bay.bay_id) {
      continue;
    }
    if (task.urgency === "CRITICAL") {
      return "critical";
    }
    if (task.urgency === "HIGH" || task.urgency === "MEDIUM") {
      hasWarning = true;
    }
  }

  for (const skuId of bay.sku_ids) {
    const inv = inventoryBySku[skuId];
    if (!inv) {
      continue;
    }
    if (inv.observed_shelf_stock === 0 || inv.stockout_probability >= 0.75) {
      return "critical";
    }
    if (inv.stockout_probability >= 0.35 || inv.observed_shelf_stock < inv.erp_stock) {
      hasWarning = true;
    }
  }

  return hasWarning ? "warning" : "healthy";
}

function healthColor(health: BayHealth): string {
  if (health === "critical") {
    return "var(--signal-critical)";
  }
  if (health === "warning") {
    return "var(--signal-amber)";
  }
  return "var(--signal-emerald)";
}

function healthLabel(health: BayHealth): string {
  if (health === "critical") {
    return "Crítico";
  }
  if (health === "warning") {
    return "Riesgo";
  }
  return "Óptimo";
}

function formatCoord(point: Vec3): string {
  return `${point.x.toFixed(1)}, ${point.y.toFixed(1)}, ${point.z.toFixed(1)}`;
}

export function SpatialTelemetryPanel(): ReactElement {
  const [viewMode, setViewMode] = useState<SpatialViewMode>("3d");
  const anchors = useGoodStockStore((state) => state.anchors);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);
  const tasks = useGoodStockStore((state) => state.tasks);
  const selectedTaskId = useGoodStockStore((state) => state.selectedTaskId);
  const selectedBayId = useGoodStockStore((state) => state.selectedBayId);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const selectBay = useGoodStockStore((state) => state.selectBay);
  const completeRestock = useGoodStockStore((state) => state.completeRestock);

  const selectedTask =
    selectedTaskId !== null
      ? tasks.find((task) => task.task_id === selectedTaskId)
      : undefined;

  const effectiveBayId = selectedBayId ?? selectedTask?.bay_id ?? null;

  const activeBay: BayAnchor | undefined =
    anchors !== null && effectiveBayId !== null
      ? anchors.bays.find((bay) => bay.bay_id === effectiveBayId)
      : undefined;

  const activeCamera: CameraAnchor | undefined =
    anchors !== null
      ? activeBay
        ? anchors.cameras.find((cam) => cam.camera_id === activeBay.camera_id)
        : anchors.cameras[0]
      : undefined;

  const baySkuEntries: BaySkuEntry[] = activeBay
    ? activeBay.sku_ids.map((skuId) => {
        const product = productsBySku[skuId];
        const inventory = inventoryBySku[skuId];
        const task = tasks.find((item) => item.sku_id === skuId);
        const shelfCap = product?.shelf_capacity ?? inventory?.erp_stock ?? 0;
        const observed = inventory?.observed_shelf_stock ?? 0;
        const deficit = task?.units_to_restock ?? Math.max(0, shelfCap - observed);
        return {
          skuId,
          name: product?.name ?? skuId,
          inventory,
          task,
          deficit,
        };
      })
    : [];

  const topDepletedEntry = baySkuEntries
    .filter((entry) => entry.deficit > 0)
    .sort((a, b) => {
      const probA = a.inventory?.stockout_probability ?? 0;
      const probB = b.inventory?.stockout_probability ?? 0;
      if (probB !== probA) {
        return probB - probA;
      }
      return b.deficit - a.deficit;
    })[0];

  const routeDistanceMeters = activeBay
    ? selectedTask && selectedTask.bay_id === activeBay.bay_id
      ? selectedTask.aisle_distance_m
      : computeRouteLengthMeters(activeBay.route_waypoints)
    : 0;

  const handleBayKeyDown = (
    event: KeyboardEvent<SVGGElement>,
    bayId: string,
  ): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectBay(bayId);
    }
  };

  const handleQuickRestock = (): void => {
    if (!topDepletedEntry || pendingAction !== null) {
      return;
    }
    void completeRestock(topDepletedEntry.skuId, topDepletedEntry.deficit);
  };

  if (anchors === null) {
    return (
      <section
        aria-label="Telemetría espacial de tienda"
        className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-[var(--accent-cobalt)]" />
            <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-[var(--ink-primary)]">
              Gemelo Espacial 3D · Plano Vivo
            </h2>
          </div>
          <span className="tabular-metric rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-xs text-[var(--ink-secondary)]">
            Cargando anclajes
          </span>
        </div>
        <div className="flex aspect-[16/9] w-full items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-sunken)] text-sm text-[var(--ink-muted)]">
          Sincronizando geometría de pasillos y cámaras CCTV...
        </div>
      </section>
    );
  }

  const projection = computeProjection(anchors);
  const backroomPt = projection.project({
    x: anchors.backroom_origin.x,
    y: anchors.backroom_origin.y,
    z: anchors.backroom_origin.z,
  });

  const routePolylinePoints = activeBay
    ? activeBay.route_waypoints
        .map((wp) => {
          const pt = projection.project(wp);
          return `${pt.px.toFixed(1)},${pt.py.toFixed(1)}`;
        })
        .join(" ")
    : "";

  const isRestockingTopSku =
    topDepletedEntry !== undefined &&
    pendingAction === `restock:${topDepletedEntry.skuId}`;

  return (
    <section
      aria-label="Telemetría espacial de tienda"
      className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-[var(--accent-cobalt)]" />
          <div>
            <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-[var(--ink-primary)]">
              Telemetría Espacial · Gemelo 3D
            </h2>
            <p className="font-mono text-xs text-[var(--ink-muted)]">
              {anchors.scene_id}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div
            role="group"
            aria-label="Modo de visualización espacial"
            className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === "3d"}
              onClick={() => setViewMode("3d")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === "3d"
                  ? "bg-[var(--accent-cobalt)] text-[var(--accent-cobalt-ink)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D isométrico
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "plan"}
              onClick={() => setViewMode("plan")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === "plan"
                  ? "bg-[var(--accent-cobalt)] text-[var(--accent-cobalt-ink)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Plano técnico
            </button>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
            <span className="h-2 w-2 rounded-full bg-[var(--signal-emerald)]" />
            Óptimo
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
            <span className="h-2 w-2 rounded-full bg-[var(--signal-amber)]" />
            Riesgo
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--signal-critical)]" />
            Crítico
          </span>
        </div>
      </header>

      <div
        data-spatial-canvas-host="true"
        className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-sunken)]"
      >
        {viewMode === "3d" ? (
          <IsometricStoreCanvas />
        ) : (
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          role="img"
          aria-label={`Plano espacial interactivo de ${anchors.scene_id}`}
          style={{ display: "block", inlineSize: "100%", height: "auto" }}
        >
          <defs>
            <pattern
              id="goodstock-floor-grid"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke="var(--border-subtle)"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            </pattern>
            <marker
              id="goodstock-route-arrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--signal-cyan)" />
            </marker>
          </defs>

          <rect
            x="0"
            y="0"
            width={SVG_WIDTH}
            height={SVG_HEIGHT}
            fill="url(#goodstock-floor-grid)"
          />

          <g>
            <rect
              x={backroomPt.px - 26}
              y={backroomPt.py - 18}
              width="52"
              height="36"
              rx="6"
              fill="var(--surface-elevated)"
              stroke="var(--accent-cobalt)"
              strokeWidth="1.5"
            />
            <circle
              cx={backroomPt.px}
              cy={backroomPt.py}
              r="4"
              fill="var(--accent-cobalt)"
            />
            <text
              x={backroomPt.px}
              y={backroomPt.py + 30}
              textAnchor="middle"
              fill="var(--ink-secondary)"
              fontSize="10"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              {anchors.backroom_origin.label}
            </text>
          </g>

          {anchors.cameras.map((camera) => {
            const camPt = projection.project(camera.position);
            const lookPt = projection.project(camera.look_at);
            const isActiveCam = activeCamera?.camera_id === camera.camera_id;
            return (
              <g key={camera.camera_id}>
                <line
                  x1={camPt.px}
                  y1={camPt.py}
                  x2={lookPt.px}
                  y2={lookPt.py}
                  stroke={isActiveCam ? "var(--signal-cyan)" : "var(--border-strong)"}
                  strokeOpacity={isActiveCam ? 0.7 : 0.25}
                  strokeWidth={isActiveCam ? 1.5 : 1}
                  strokeDasharray="3 4"
                />
                <circle
                  cx={camPt.px}
                  cy={camPt.py}
                  r={isActiveCam ? 6 : 4.5}
                  fill={isActiveCam ? "var(--signal-cyan)" : "var(--surface-panel)"}
                  stroke={isActiveCam ? "var(--ink-primary)" : "var(--border-strong)"}
                  strokeWidth="1.5"
                />
                <text
                  x={camPt.px}
                  y={camPt.py - 10}
                  textAnchor="middle"
                  fill={isActiveCam ? "var(--signal-cyan)" : "var(--ink-muted)"}
                  fontSize="9"
                  fontFamily="var(--font-mono)"
                  fontWeight="600"
                >
                  {camera.camera_id.replace("CAM-", "")}
                </text>
              </g>
            );
          })}

          {activeBay && routePolylinePoints.length > 0 ? (
            <g>
              <polyline
                points={routePolylinePoints}
                fill="none"
                stroke="var(--signal-cyan)"
                strokeOpacity="0.24"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={routePolylinePoints}
                fill="none"
                stroke="var(--signal-cyan)"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                strokeLinecap="round"
                strokeLinejoin="round"
                markerEnd="url(#goodstock-route-arrow)"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="28"
                  to="0"
                  dur="1.2s"
                  repeatCount="indefinite"
                />
              </polyline>
              {activeBay.route_waypoints.map((wp, index) => {
                const wpPt = projection.project(wp);
                return (
                  <circle
                    key={`${activeBay.bay_id}-wp-${index}`}
                    cx={wpPt.px}
                    cy={wpPt.py}
                    r={index === activeBay.route_waypoints.length - 1 ? 4.5 : 3}
                    fill="var(--signal-cyan)"
                  />
                );
              })}
            </g>
          ) : null}

          {anchors.bays.map((bay) => {
            const pMin = projection.project(bay.bounds_min);
            const pMax = projection.project(bay.bounds_max);
            const rectX = Math.min(pMin.px, pMax.px);
            const rectY = Math.min(pMin.py, pMax.py);
            const rectW = Math.max(26, Math.abs(pMax.px - pMin.px));
            const rectH = Math.max(46, Math.abs(pMax.py - pMin.py));
            const centerX = rectX + rectW / 2;
            const centerY = rectY + rectH / 2;

            const health = resolveBayHealth(bay, inventoryBySku, tasks);
            const tone = healthColor(health);
            const isSelected = activeBay?.bay_id === bay.bay_id;

            const totalObserved = bay.sku_ids.reduce((acc, skuId) => {
              return acc + (inventoryBySku[skuId]?.observed_shelf_stock ?? 0);
            }, 0);

            return (
              <g
                key={bay.bay_id}
                role="button"
                tabIndex={0}
                aria-label={`${bay.bay_id} ${bay.aisle}, estado ${healthLabel(health)}, ${totalObserved} unidades en estante`}
                aria-pressed={isSelected}
                onClick={() => selectBay(bay.bay_id)}
                onKeyDown={(event) => handleBayKeyDown(event, bay.bay_id)}
                className="cursor-pointer outline-none"
              >
                {health === "critical" ? (
                  <rect
                    x={rectX - 5}
                    y={rectY - 5}
                    width={rectW + 10}
                    height={rectH + 10}
                    rx="9"
                    fill="none"
                    stroke="var(--signal-critical)"
                    strokeWidth="2"
                    className="animate-pulse"
                    opacity="0.7"
                  />
                ) : null}

                <rect
                  x={rectX}
                  y={rectY}
                  width={rectW}
                  height={rectH}
                  rx="6"
                  fill={tone}
                  fillOpacity={isSelected ? 0.32 : 0.16}
                  stroke={isSelected ? "var(--ink-primary)" : tone}
                  strokeWidth={isSelected ? 2.5 : 1.75}
                />

                <text
                  x={centerX}
                  y={centerY - 4}
                  textAnchor="middle"
                  fill="var(--ink-primary)"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  fontWeight="700"
                >
                  {bay.bay_id.replace("BAY-", "")}
                </text>
                <text
                  x={centerX}
                  y={centerY + 11}
                  textAnchor="middle"
                  fill="var(--ink-secondary)"
                  fontSize="9"
                  fontFamily="var(--font-mono)"
                >
                  {totalObserved}u
                </text>
              </g>
            );
          })}
        </svg>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5">
          {activeBay ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[var(--accent-cobalt)]" />
                    <h3 className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                      {activeBay.bay_id} · {activeBay.aisle}
                    </h3>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--ink-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      <RouteIcon className="h-3.5 w-3.5 text-[var(--signal-cyan)]" />
                      {anchors.backroom_origin.label} →{" "}
                      <strong className="tabular-metric text-[var(--ink-primary)]">
                        {routeDistanceMeters.toFixed(1)} m
                      </strong>
                    </span>
                    <span className="tabular-metric text-[var(--ink-muted)]">
                      {activeBay.sku_ids.length} SKUs
                    </span>
                  </div>
                </div>

                {topDepletedEntry ? (
                  <button
                    type="button"
                    disabled={pendingAction !== null}
                    onClick={handleQuickRestock}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-cobalt)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-cobalt-ink)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                    {isRestockingTopSku ? "Reponiendo..." : "Marcar repuesto"}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-2.5 py-1 text-xs font-medium text-[var(--signal-emerald)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Estante completo
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  <span>Rayos X · Estante vs ERP</span>
                  <span>Visión / ERP</span>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {baySkuEntries.map((entry) => {
                    const observed = entry.inventory?.observed_shelf_stock ?? 0;
                    const erp = entry.inventory?.erp_stock ?? 0;
                    const riskPct = Math.round(
                      (entry.inventory?.stockout_probability ?? 0) * 100,
                    );
                    const hasDrift = erp > observed;
                    const isZero = observed === 0;
                    return (
                      <li
                        key={entry.skuId}
                        className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--ink-primary)]">
                            {entry.name}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                            {entry.skuId} · Riesgo {riskPct}%
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 font-mono">
                          <span
                            className={`tabular-metric rounded px-1.5 py-0.5 font-semibold ${
                              isZero
                                ? "bg-[var(--signal-critical)]/15 text-[var(--signal-critical)]"
                                : hasDrift
                                  ? "bg-[var(--signal-amber)]/15 text-[var(--signal-amber)]"
                                  : "bg-[var(--signal-emerald)]/15 text-[var(--signal-emerald)]"
                            }`}
                          >
                            {observed}
                          </span>
                          <span className="text-[var(--ink-muted)]">/</span>
                          <span className="tabular-metric text-[var(--ink-secondary)]">
                            {erp}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-6 text-center">
              <MapPin className="h-5 w-5 text-[var(--ink-muted)]" />
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                Selecciona un estante o tarea prioritaria
              </p>
              <p className="max-w-xs text-xs text-[var(--ink-muted)]">
                Haz clic en cualquier bahía del plano para trazar la ruta desde{" "}
                {anchors.backroom_origin.label} e inspeccionar el stock en Rayos X.
              </p>
            </div>
          )}
        </div>

        <aside
          aria-label="Cámara CCTV Picture-in-Picture"
          className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Camera className="h-3.5 w-3.5 shrink-0 text-[var(--signal-cyan)]" />
              <span className="truncate font-mono text-xs font-semibold text-[var(--ink-primary)]">
                {activeCamera?.camera_id ?? "SIN CÁMARA"}
              </span>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--signal-critical)]/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--signal-critical)]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--signal-critical)]" />
              PiP CCTV
            </span>
          </div>

          {activeCamera ? (
            <>
              <div className="relative bg-[var(--surface-sunken)]">
                <img
                  src={activeCamera.reference_frame_url}
                  alt={activeCamera.label}
                  className="block aspect-video w-full object-cover"
                />
              </div>
              <div className="flex flex-col gap-1 px-3 py-2.5 text-xs">
                <p className="truncate font-medium text-[var(--ink-primary)]">
                  {activeCamera.label}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[11px] text-[var(--ink-muted)]">
                  <span className="tabular-metric">
                    Pos ({formatCoord(activeCamera.position)})
                  </span>
                  <span className="tabular-metric">
                    Foco ({formatCoord(activeCamera.look_at)})
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex aspect-video items-center justify-center text-xs text-[var(--ink-muted)]">
              Sin señal de cámara configurada
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
