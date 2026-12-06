import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";
import { createPortal } from "react-dom";
import { Check, Footprints, PackagePlus, PackageX, Send } from "lucide-react";
import type { AssignmentStatus, UrgencyLevel } from "../../services/api_client";

type ShelfMeterProps = {
  observedStock: number;
  shelfCapacity: number;
  backroomStock: number;
  pendingRemovals: number;
  activeCartQty?: number;
  misplacedQty?: number;
  storeTotalStock: number;
  assignmentStatus: AssignmentStatus;
  urgency: UrgencyLevel;
};

type RestockActionProps = {
  observedStock: number;
  shelfCapacity: number;
  backroomStock: number;
  assignmentStatus: AssignmentStatus;
  isLoading: boolean;
  emphasis?: "primary" | "secondary";
  onDispatch: () => void;
  onCancel: () => void;
};

type RestockProgressControlProps = ShelfMeterProps &
  RestockActionProps & {
    size?: "tile" | "compact";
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

function barFillClass(
  assignmentStatus: AssignmentStatus,
  tone: "bad" | "danger" | "normal",
): string {
  if (assignmentStatus === "RESTOCKING") {
    return "bg-[var(--state-ok)]";
  }
  switch (tone) {
    case "bad":
      return "bg-[var(--signal-critical)]";
    case "danger":
      return "bg-[var(--attention)]";
    case "normal":
      return "bg-[var(--ink-primary)]";
  }
}

export function ShelfMeter({
  observedStock,
  shelfCapacity,
  backroomStock,
  pendingRemovals,
  activeCartQty,
  misplacedQty,
  storeTotalStock,
  assignmentStatus,
  urgency,
}: ShelfMeterProps): ReactElement {
  const safeCap = Math.max(1, shelfCapacity);
  const resolvedMisplaced = misplacedQty ?? 0;
  const resolvedCartQty = activeCartQty ?? Math.max(0, pendingRemovals - resolvedMisplaced);
  const pct = Math.max(0, Math.min(100, Math.round((observedStock / safeCap) * 100)));
  const tone = resolveSeverityTone(observedStock, safeCap, urgency);

  const tooltipId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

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
    updateCoords();
    setTooltipOpen(true);
  }, [updateCoords]);

  const closeTooltip = useCallback((): void => {
    setTooltipOpen(false);
  }, []);

  useEffect(() => {
    if (!tooltipOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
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
  }, [tooltipOpen, updateCoords]);

  const segmented = safeCap <= 48;

  return (
    <div className="w-full">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Detalle del stock en góndola, ${observedStock} de ${safeCap}`}
        aria-describedby={tooltipId}
        onClick={(event) => {
          event.stopPropagation();
          if (tooltipOpen) {
            closeTooltip();
          } else {
            openTooltip();
          }
        }}
        onPointerEnter={openTooltip}
        onPointerLeave={closeTooltip}
        onFocus={openTooltip}
        onBlur={closeTooltip}
        className="flex min-h-11 w-full cursor-help flex-col justify-center gap-1.5 rounded text-left"
      >
        <span
          role="progressbar"
          aria-label="Nivel en góndola observado por cámaras"
          aria-valuemin={0}
          aria-valuemax={safeCap}
          aria-valuenow={observedStock}
          style={{ "--units": safeCap } as CSSProperties}
          className={`block h-3.5 w-full ${segmented ? "shelf-units" : "rounded-sm"}`}
        >
          <span
            style={{
              backgroundImage: `linear-gradient(90deg, transparent ${pct}%, var(--surface-sunken) ${pct}%)`,
            }}
            className={`block size-full ${barFillClass(assignmentStatus, tone)}`}
          />
        </span>
        <span className="text-sm tabular-nums text-[var(--ink-secondary)]">
          <strong className="text-[var(--ink-primary)]">{observedStock}</strong> de {safeCap} en sala
        </span>
      </button>

      {tooltipOpen && coords !== null
        ? createPortal(
            <div
              id={tooltipId}
              role="tooltip"
              style={{
                top: `${coords.top}px`,
                right: `${coords.right}px`,
                transform: coords.placeBelow ? "translateY(0)" : "translateY(-100%)",
              }}
              className="pointer-events-none fixed z-50 w-56 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 text-xs shadow-lg"
            >
              <div className="mb-2 flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5">
                <span className="font-semibold text-[var(--ink-primary)]">Total en tienda</span>
                <span className="tabular-nums text-sm font-bold tabular-nums text-[var(--ink-primary)]">
                  {storeTotalStock} un.
                </span>
              </div>
              <dl className="flex flex-col gap-1 text-xs tabular-nums">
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
                  <dd className="font-medium text-[var(--ink-secondary)]">{resolvedCartQty} un.</dd>
                </div>
                {resolvedMisplaced > 0 ? (
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--signal-amber)]">Dispersos en sala</dt>
                    <dd className="font-semibold text-[var(--signal-amber)]">{resolvedMisplaced} un.</dd>
                  </div>
                ) : null}
              </dl>
            </div>,
            document.body,
          )
        : null}

    </div>
  );
}

export function RestockAction({
  observedStock,
  shelfCapacity,
  backroomStock,
  assignmentStatus,
  isLoading,
  emphasis = "secondary",
  onDispatch,
  onCancel,
}: RestockActionProps): ReactElement {
  const isFull = observedStock >= Math.max(1, shelfCapacity);

  if (assignmentStatus === "IDLE" && isFull) {
    return (
      <p className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--state-ok)]">
        <Check aria-hidden="true" className="size-4 shrink-0" />
        Góndola llena
      </p>
    );
  }

  if (assignmentStatus === "IDLE" && backroomStock <= 0) {
    return (
      <p className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--signal-amber)]">
        <PackageX aria-hidden="true" className="size-4 shrink-0" />
        Sin stock en bodega
      </p>
    );
  }

  if (assignmentStatus === "IDLE") {
    return (
      <button
        type="button"
        disabled={isLoading}
        onClick={onDispatch}
        className={`btn ${emphasis === "primary" ? "btn-primary min-h-13 w-full text-base" : "btn-secondary"}`}
      >
        <Send aria-hidden="true" className="size-4 shrink-0" />
        {isLoading ? "Enviando…" : "Enviar reposición"}
      </button>
    );
  }

  if (assignmentStatus === "DISPATCHED") {
    return (
      <div className="flex flex-wrap items-center gap-x-1">
        <p role="status" className="flex items-center gap-1.5 text-sm font-bold text-[var(--state-ok)]">
          <Footprints aria-hidden="true" className="size-4" /> En camino
        </p>
        <button type="button" disabled={isLoading} onClick={onCancel} className="btn btn-quiet">
          {isLoading ? "Cancelando…" : "Cancelar envío"}
        </button>
      </div>
    );
  }

  return (
    <p
      role="status"
      className="flex min-h-11 items-center gap-1.5 rounded-md bg-[var(--state-ok-soft)] px-3 text-sm font-bold text-[var(--state-ok)]"
    >
      <PackagePlus aria-hidden="true" className="size-4 shrink-0" />
      Reponiendo
    </p>
  );
}

export function RestockActionButton({
  size = "tile",
  isLoading,
  emphasis,
  onDispatch,
  onCancel,
  ...meter
}: RestockProgressControlProps): ReactElement {
  return (
    <div className={`flex shrink-0 flex-col gap-2 ${size === "compact" ? "w-48" : "w-full sm:w-52"}`}>
      <ShelfMeter {...meter} />
      <RestockAction
        observedStock={meter.observedStock}
        shelfCapacity={meter.shelfCapacity}
        backroomStock={meter.backroomStock}
        assignmentStatus={meter.assignmentStatus}
        isLoading={isLoading}
        emphasis={emphasis}
        onDispatch={onDispatch}
        onCancel={onCancel}
      />
    </div>
  );
}
