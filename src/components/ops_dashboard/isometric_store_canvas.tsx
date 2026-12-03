import type { ReactElement } from "react";
import { AlertTriangle } from "lucide-react";
import { useIsometricScene } from "../../hooks/use_isometric_scene";

export function IsometricStoreCanvas(): ReactElement {
  const { containerRef, webglError, hasBays } = useIsometricScene();

  if (webglError !== null) {
    return (
      <div
        role="status"
        className="flex h-[320px] sm:h-[360px] flex-col items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-6 text-center"
      >
        <AlertTriangle className="h-6 w-6 text-[var(--signal-amber)]" />
        <p className="text-sm font-semibold text-[var(--ink-primary)]">
          Vista 3D no disponible en este navegador
        </p>
      </div>
    );
  }

  if (!hasBays) {
    return (
      <div className="flex h-[320px] sm:h-[360px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-sm text-[var(--ink-secondary)]">
        Cargando mapa 3D...
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Mapa 3D interactivo de la tienda"
      className="relative h-[320px] sm:h-[360px] w-full cursor-grab overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#09090b] active:cursor-grabbing"
    />
  );
}
