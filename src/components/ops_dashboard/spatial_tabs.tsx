import type { ReactElement } from "react";
import { Box, Camera, Map as MapIcon } from "lucide-react";
import type { SpatialTabId } from "../../context/ops_ui_context";

type SpatialTabsProps = {
  activeTab: SpatialTabId;
  onChangeTab: (tab: SpatialTabId) => void;
};

const SPATIAL_TABS: { id: SpatialTabId; label: string; icon: ReactElement }[] = [
  { id: "3d", label: "Mapa 3D", icon: <Box className="size-4" /> },
  { id: "cameras", label: "Cámaras", icon: <Camera className="size-4" /> },
  { id: "plan", label: "Plano", icon: <MapIcon className="size-4" /> },
];

export function SpatialTabs({
  activeTab,
  onChangeTab,
}: SpatialTabsProps): ReactElement {
  return (
    <div
      role="tablist"
      aria-label="Vistas del mapa de sala"
      className="grid grid-cols-3 border-b border-[var(--border-subtle)]"
    >
      {SPATIAL_TABS.map((tab) => {
        const isSelected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`spatial-tab-${tab.id}`}
            aria-selected={isSelected}
            onClick={() => onChangeTab(tab.id)}
            className={`relative inline-flex cursor-pointer items-center justify-center gap-2 px-3 py-2 text-sm font-semibold transition-colors ${
              isSelected
                ? "text-[var(--ink-primary)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {isSelected ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 border-b-[3px] border-[var(--brand-green)]"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
