"use client";

import type { ReactElement } from "react";
import { Map as MapIcon } from "lucide-react";
import { PriorityQueue } from "../components/ops_dashboard/priority_queue";
import { SpatialTelemetryPanel } from "../components/ops_dashboard/spatial_telemetry_panel";

export function ReposicionesPage(): ReactElement {
  return (
    <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <a
          href="#mapa-de-sala"
          className="inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-[var(--action-text)] underline underline-offset-4 lg:hidden"
        >
          <MapIcon aria-hidden="true" className="size-4" />
          Ir al mapa de sala
        </a>
        <PriorityQueue />
      </div>
      <div
        id="mapa-de-sala"
        className="flex min-w-0 scroll-mt-4 flex-col gap-4 lg:sticky lg:top-4 lg:self-start"
      >
        <SpatialTelemetryPanel />
      </div>
    </div>
  );
}
