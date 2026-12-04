import type { ReactElement } from "react";

export type CuadraLogoProps = {
  compact?: boolean;
};

export function CuadraLogo({ compact = false }: CuadraLogoProps): ReactElement {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        className="size-8 shrink-0 rounded-lg"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill="var(--cuadra-accent)"
        />
        <rect
          x="6"
          y="6"
          width="9"
          height="9"
          rx="2"
          fill="var(--cuadra-accent-ink)"
        />
        <rect
          x="17"
          y="6"
          width="9"
          height="9"
          rx="2"
          fill="var(--cuadra-accent-ink)"
          fillOpacity="0.45"
        />
        <rect
          x="6"
          y="17"
          width="9"
          height="9"
          rx="2"
          fill="var(--cuadra-accent-ink)"
        />
        <rect
          x="17"
          y="17"
          width="9"
          height="9"
          rx="2"
          fill="var(--cuadra-accent-ink)"
        />
      </svg>
      {compact ? (
        <span className="sr-only">Cuadra</span>
      ) : (
        <span className="font-display text-xl font-bold tracking-tight text-[var(--ink-primary)]">
          Cuadra
        </span>
      )}
    </span>
  );
}
