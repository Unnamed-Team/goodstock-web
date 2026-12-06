import type { ReactElement } from "react";
import { AlertTriangle } from "lucide-react";
import { useIsometricScene } from "../../hooks/use_isometric_scene";

export function IsometricStoreCanvas(): ReactElement {
  const { containerRef, webglError, hasBays } = useIsometricScene();

  if (webglError !== null) {
    return (
      <div
        role="status"
        className="flex h-[320px] sm:h-[360px] flex-col items-center justify-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-6 text-center"
      >
        <AlertTriangle className="h-6 w-6 text-[var(--signal-amber)]" />
        <p className="text-sm font-semibold text-[var(--ink-primary)]">
          Este navegador no puede mostrar el mapa 3D. Usa la pestaña Plano.
        </p>
      </div>
    );
  }

  if (!hasBays) {
    return (
      <div className="flex h-[320px] sm:h-[360px] items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-sm text-[var(--ink-secondary)]">
        Cargando el mapa 3D…
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Mapa 3D interactivo de la tienda"
      className="relative h-[320px] sm:h-[360px] w-full cursor-grab overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[#dde3ea] active:cursor-grabbing"
    />
  );
}
