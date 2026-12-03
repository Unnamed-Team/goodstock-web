import { useMemo } from "react";
import type { KeyboardEvent, ReactElement } from "react";
import type {
  BayAnchor,
  RestockTask,
  SkuInventoryState,
  StoreAnchorsContract,
} from "../../services/api_client";
import {
  FLOORPLAN_HEIGHT,
  FLOORPLAN_WIDTH,
  computeBayHealthMap,
  computeSceneBounds,
  projectVec3,
} from "../../services/spatial_projection";

type FloorplanSvgMapProps = {
  anchors: StoreAnchorsContract;
  activeBay: BayAnchor | null;
  inventoryBySku: Record<string, SkuInventoryState>;
  tasks: RestockTask[];
  onSelectBay: (bayId: string) => void;
};

export function FloorplanSvgMap({
  anchors,
  activeBay,
  inventoryBySku,
  tasks,
  onSelectBay,
}: FloorplanSvgMapProps): ReactElement {
  const bounds = useMemo(() => computeSceneBounds(anchors), [anchors]);

  const bayHealthMap = useMemo(
    () => computeBayHealthMap(anchors, inventoryBySku, tasks),
    [anchors, inventoryBySku, tasks],
  );

  const backroomPoint = projectVec3(anchors.backroom_origin, bounds);

  const routePoints =
    activeBay !== null
      ? activeBay.route_waypoints
          .map((wp) => projectVec3(wp, bounds))
          .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
          .join(" ")
      : "";

  const handleBayKeyDown = (
    event: KeyboardEvent<SVGGElement>,
    bayId: string,
  ): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectBay(bayId);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
      <svg
        viewBox={`0 0 ${FLOORPLAN_WIDTH} ${FLOORPLAN_HEIGHT}`}
        role="img"
        aria-label="Plano de pasillos y góndolas"
        style={{ display: "block", inlineSize: "100%", blockSize: "auto" }}
      >
        <defs>
          <pattern id="goodstock-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect width={FLOORPLAN_WIDTH} height={FLOORPLAN_HEIGHT} fill="url(#goodstock-grid)" />

        {routePoints.length > 0 ? (
          <polyline
            points={routePoints}
            fill="none"
            stroke="var(--brand-green)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="8 6"
          >
            <animate
              attributeName="stroke-dashoffset"
              from="28"
              to="0"
              dur="1.1s"
              repeatCount="indefinite"
            />
          </polyline>
        ) : null}

        <g>
          <circle
            cx={backroomPoint.x}
            cy={backroomPoint.y}
            r="10"
            fill="var(--accent-primary)"
            fillOpacity="0.16"
            stroke="var(--accent-primary)"
            strokeWidth="2"
          />
          <circle cx={backroomPoint.x} cy={backroomPoint.y} r="4" fill="var(--accent-primary)" />
          <text
            x={backroomPoint.x}
            y={backroomPoint.y - 15}
            textAnchor="middle"
            fill="var(--ink-primary)"
            fontSize="11"
            fontWeight="600"
          >
            {anchors.backroom_origin.label}
          </text>
        </g>

        {anchors.bays.map((bay) => {
          const p1 = projectVec3(bay.bounds_min, bounds);
          const p2 = projectVec3(bay.bounds_max, bounds);
          const rectX = Math.min(p1.x, p2.x);
          const rectY = Math.min(p1.y, p2.y);
          const rectW = Math.max(58, Math.abs(p2.x - p1.x));
          const rectH = Math.max(38, Math.abs(p2.y - p1.y));
          const centerX = rectX + rectW / 2;
          const centerY = rectY + rectH / 2;
          const health = bayHealthMap[bay.bay_id] ?? "healthy";
          const isSelected = activeBay?.bay_id === bay.bay_id;

          const strokeColor =
            health === "critical"
              ? "var(--signal-critical)"
              : health === "warn"
                ? "var(--signal-amber)"
                : "var(--brand-green-text)";

          const shortAisle = bay.aisle.split("·")[0]?.trim() ?? bay.aisle;

          return (
            <g
              key={bay.bay_id}
              role="button"
              tabIndex={0}
              aria-label={`Seleccionar ${bay.aisle}`}
              onClick={() => onSelectBay(bay.bay_id)}
              onKeyDown={(event) => handleBayKeyDown(event, bay.bay_id)}
              style={{ cursor: "pointer" }}
            >
              {health === "critical" ? (
                <rect
                  x={rectX - 4}
                  y={rectY - 4}
                  width={rectW + 8}
                  height={rectH + 8}
                  rx="10"
                  fill="none"
                  stroke="var(--signal-critical)"
                  strokeWidth="2"
                  strokeOpacity="0.55"
                >
                  <animate
                    attributeName="stroke-opacity"
                    values="0.85;0.15;0.85"
                    dur="1.4s"
                    repeatCount="indefinite"
                  />
                </rect>
              ) : null}

              <rect
                x={rectX}
                y={rectY}
                width={rectW}
                height={rectH}
                rx="7"
                fill={strokeColor}
                fillOpacity={isSelected ? "0.24" : "0.12"}
                stroke={isSelected ? "var(--ink-primary)" : strokeColor}
                strokeWidth={isSelected ? "2.5" : "1.8"}
              />

              <text
                x={centerX}
                y={centerY + 4}
                textAnchor="middle"
                fill="var(--ink-primary)"
                fontSize="11"
                fontWeight="700"
              >
                {shortAisle}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
