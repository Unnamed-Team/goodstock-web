import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
} from "react";
import { createPortal } from "react-dom";
import { Check, Cog, Footprints, PackagePlus, PackageX } from "lucide-react";
import type { AssignmentStatus, UrgencyLevel } from "../../services/api_client";

type RestockProgressControlProps = {
  observedStock: number;
  shelfCapacity: number;
  backroomStock: number;
  pendingRemovals: number;
  storeTotalStock: number;
  assignmentStatus: AssignmentStatus;
  urgency: UrgencyLevel;
  isLoading: boolean;
  size?: "tile" | "compact";
  onDispatch: () => void;
  onCancel: () => void;
};

type TooltipCoords = {
  top: number;
  right: number;
  placeBelow: boolean;
};

function resolveSeverityTone(
  observedStock: number,
  shelfCapacity: number,
  urgency: UrgencyLevel,
): "bad" | "danger" | "normal" {
  const safeCap = Math.max(1, shelfCapacity);
  if (observedStock >= safeCap) {
    return "normal";
  }
  const ratio = observedStock / safeCap;
  if (urgency === "CRITICAL" || observedStock <= 2 || ratio <= 0.15) {
    return "bad";
  }
  if (urgency === "HIGH" || ratio <= 0.45) {
    return "danger";
  }
  return "normal";
}

function stockNumberColorClass(tone: "bad" | "danger" | "normal"): string {
  switch (tone) {
    case "bad":
      return "text-[var(--signal-critical)]";
    case "danger":
      return "text-[var(--signal-amber)]";
    case "normal":
      return "text-[var(--ink-primary)]";
  }
}

function barFillClass(
  assignmentStatus: AssignmentStatus,
  tone: "bad" | "danger" | "normal",
): string {
  if (assignmentStatus === "RESTOCKING") {
    return "bg-[var(--brand-green)]";
  }
  switch (tone) {
    case "bad":
      return "bg-[var(--signal-critical)]";
    case "danger":
      return "bg-[var(--signal-amber)]";
    case "normal":
      return "bg-[var(--ink-primary)]";
  }
}

export function RestockActionButton({
  observedStock,
  shelfCapacity,
  backroomStock,
  pendingRemovals,
  storeTotalStock,
  assignmentStatus,
  urgency,
  isLoading,
  size = "tile",
  onDispatch,
  onCancel,
}: RestockProgressControlProps): ReactElement {
  const safeCap = Math.max(1, shelfCapacity);
  const pct = Math.max(0, Math.min(100, Math.round((observedStock / safeCap) * 100)));
  const isFull = observedStock >= safeCap;
  const tone = resolveSeverityTone(observedStock, safeCap, urgency);

  const tooltipId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const clearCloseTimer = useCallback((): void => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updateCoords = useCallback((): void => {
    const el = triggerRef.current;
    if (el === null) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const placeBelow = rect.top < 156;
    setCoords({
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      right: Math.max(12, window.innerWidth - rect.right),
      placeBelow,
    });
  }, []);

  const openTooltip = useCallback((): void => {
    clearCloseTimer();
    updateCoords();
    setTooltipOpen(true);
  }, [clearCloseTimer, updateCoords]);

  const scheduleCloseTooltip = useCallback((): void => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setTooltipOpen(false);
    }, 120);
  }, [clearCloseTimer]);

  useEffect(() => {
    if (!tooltipOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        clearCloseTimer();
        setTooltipOpen(false);
      }
    };
    const handleViewportChange = (): void => {
      updateCoords();
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [tooltipOpen, clearCloseTimer, updateCoords]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  return (
    <div className={`flex shrink-0 flex-col gap-2 ${size === "compact" ? "w-40" : "w-full sm:w-44"}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Detalle del stock en góndola, ${observedStock} de ${safeCap}`}
        aria-describedby={tooltipId}
        onClick={(event) => {
          event.stopPropagation();
          if (tooltipOpen) {
            clearCloseTimer();
            setTooltipOpen(false);
          } else {
            openTooltip();
          }
        }}
        onPointerEnter={openTooltip}
        onPointerLeave={scheduleCloseTooltip}
        onFocus={openTooltip}
        onBlur={scheduleCloseTooltip}
        className="flex min-h-11 w-full cursor-help flex-col justify-center gap-1 rounded-md px-1 py-0.5 text-left hover:bg-[var(--surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
      >
        <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
          <span className="text-[var(--ink-secondary)]">Góndola</span>
          <span className={`text-sm font-bold leading-none ${stockNumberColorClass(tone)}`}>
            {observedStock}
          </span>
          <span className="text-[var(--ink-muted)]">/ {safeCap}</span>
        </div>
        <div
          role="progressbar"
          aria-label="Nivel en góndola observado por cámaras"
          aria-valuemin={0}
          aria-valuemax={safeCap}
          aria-valuenow={observedStock}
          className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-sunken)]"
        >
          <div
            style={{ width: `${pct}%` }}
            className={`h-full rounded-full transition-[width] duration-300 ${barFillClass(assignmentStatus, tone)}`}
          />
        </div>
      </button>

      {tooltipOpen && coords !== null
        ? createPortal(
            <div
              id={tooltipId}
              role="tooltip"
              onPointerEnter={clearCloseTimer}
              onPointerLeave={scheduleCloseTooltip}
              style={{
                top: `${coords.top}px`,
                right: `${coords.right}px`,
                transform: coords.placeBelow ? "translateY(0)" : "translateY(-100%)",
              }}
              className="fixed z-50 w-56 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 text-xs shadow-lg"
            >
              <div className="mb-2 flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5">
                <span className="font-semibold text-[var(--ink-primary)]">Total en tienda</span>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--ink-primary)]">
                  {storeTotalStock} un.
                </span>
              </div>
              <dl className="flex flex-col gap-1 font-mono text-[11px] tabular-nums">
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--ink-secondary)]">En trastienda</dt>
                  <dd className="font-semibold text-[var(--ink-primary)]">{backroomStock} un.</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--ink-secondary)]">En góndola</dt>
                  <dd className="font-medium text-[var(--ink-primary)]">{observedStock} un.</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--ink-secondary)]">En carros</dt>
                  <dd className="font-medium text-[var(--ink-secondary)]">{pendingRemovals} un.</dd>
                </div>
              </dl>
            </div>,
            document.body,
          )
        : null}

      {assignmentStatus === "IDLE" && isFull ? (
        <button
          type="button"
          disabled
          className="flex min-h-11 w-full cursor-default items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)] px-3 text-xs font-medium text-[var(--ink-muted)]"
        >
          <Check className="size-3.5 shrink-0" />
          <span>Góndola llena</span>
        </button>
      ) : assignmentStatus === "IDLE" && backroomStock <= 0 ? (
        <button
          type="button"
          disabled
          className="flex min-h-11 w-full cursor-default items-center justify-center gap-1.5 rounded-lg border border-[var(--signal-amber)]/35 bg-[var(--signal-amber)]/10 px-3 text-xs font-medium text-[var(--signal-amber)]"
        >
          <PackageX className="size-3.5 shrink-0" />
          <span>Sin stock en bodega</span>
        </button>
      ) : assignmentStatus === "IDLE" ? (
        <button
          type="button"
          disabled={isLoading}
          onClick={onDispatch}
          className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--brand-green-border)] bg-[var(--brand-green)] px-3 text-sm font-semibold text-[var(--brand-green-ink)] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Cog className="size-3.5 shrink-0 stroke-[2.25]" />
          <span>{isLoading ? "Enviando…" : "Enviar reposición"}</span>
        </button>
      ) : assignmentStatus === "DISPATCHED" ? (
        <div>
          <p role="status" className="flex items-center gap-1.5 px-1 text-sm font-semibold">
            <Footprints aria-hidden="true" className="size-4 text-[var(--brand-green-text)]" /> En camino
          </p>
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="min-h-11 px-1 text-sm text-[var(--signal-critical)] hover:underline disabled:opacity-50"
          >
            {isLoading ? "Cancelando…" : "Cancelar envío"}
          </button>
        </div>
      ) : (
        <div role="status" className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-green)]/15 px-3 text-sm font-semibold text-[var(--brand-green-text)]">
          <PackagePlus aria-hidden="true" className="size-4 shrink-0" />
          <span>Reponiendo</span>
        </div>
      )}
    </div>
  );
}
