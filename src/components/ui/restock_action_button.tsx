import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";
import { createPortal } from "react-dom";
import { Check, Footprints, PackagePlus, PackageX, Send } from "lucide-react";
import type { AssignmentStatus, UrgencyLevel } from "../../services/api_client";

const CELL_SIZE_PX = 9;
const CELL_GAP_PX = 3;
const CELL_PITCH_PX = CELL_SIZE_PX + CELL_GAP_PX;
const MAX_VISIBLE_ROWS = 3;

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
  showCaption?: boolean;
};

type RestockActionProps = {
  observedStock: number;
  shelfCapacity: number;
  backroomStock: number;
  assignmentStatus: AssignmentStatus;
  isLoading: boolean;
  canDispatch?: boolean;
  emphasis?: "primary" | "secondary";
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
  if (observedStock >= shelfCapacity) {
    return "normal";
  }
  if (urgency === "CRITICAL") {
    return "bad";
  }
  return urgency === "HIGH" ? "danger" : "normal";
}

function cellFillClass(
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
  showCaption = true,
}: ShelfMeterProps): ReactElement {
  const safeCap = Math.max(1, shelfCapacity);
  const clampedObserved = Math.max(0, Math.min(safeCap, observedStock));
  const resolvedMisplaced = misplacedQty ?? 0;
  const resolvedCartQty = activeCartQty ?? Math.max(0, pendingRemovals - resolvedMisplaced);
  const tone = resolveSeverityTone(clampedObserved, safeCap, urgency);
  const activeFill = cellFillClass(assignmentStatus, tone);

  const tooltipId = useId();
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const lastScrolledStockRef = useRef<number | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  useEffect(() => {
    const el = triggerRef.current;
    if (el === null) {
      return;
    }
    const updateWidth = (): void => {
      setContainerWidth(el.clientWidth);
    };
    updateWidth();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry !== undefined) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  const isOverflowing = useMemo((): boolean => {
    if (containerWidth <= 0) {
      return false;
    }
    const colsPerView = Math.max(1, Math.floor((containerWidth + CELL_GAP_PX) / CELL_PITCH_PX));
    const neededRows = Math.ceil(safeCap / colsPerView);
    return neededRows > MAX_VISIBLE_ROWS;
  }, [containerWidth, safeCap]);

  useEffect(() => {
    if (!isOverflowing) {
      lastScrolledStockRef.current = null;
      return;
    }
    const scroller = scrollerRef.current;
    if (scroller === null) {
      return;
    }
    if (lastScrolledStockRef.current === clampedObserved) {
      return;
    }
    const isInitial = lastScrolledStockRef.current === null;
    lastScrolledStockRef.current = clampedObserved;
    const frontierCol = Math.floor(Math.max(0, clampedObserved - 1) / MAX_VISIBLE_ROWS);
    const targetLeft = Math.max(0, frontierCol * CELL_PITCH_PX - scroller.clientWidth * 0.65);
    scroller.scrollTo({
      left: targetLeft,
      behavior: isInitial ? "auto" : "smooth",
    });
  }, [clampedObserved, isOverflowing]);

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

  const gridStyle: CSSProperties = isOverflowing
    ? {
        display: "grid",
        gridTemplateRows: `repeat(${MAX_VISIBLE_ROWS}, ${CELL_SIZE_PX}px)`,
        gridAutoFlow: "column",
        gridAutoColumns: `${CELL_SIZE_PX}px`,
        gap: `${CELL_GAP_PX}px`,
        inlineSize: "max-content",
      }
    : {
        display: "grid",
        gridTemplateColumns: `repeat(auto-fill, ${CELL_SIZE_PX}px)`,
        gridAutoRows: `${CELL_SIZE_PX}px`,
        gap: `${CELL_GAP_PX}px`,
        inlineSize: "100%",
      };

  const units = useMemo(() => Array.from({ length: safeCap }, (_, index) => index), [safeCap]);

  return (
    <div className="min-w-0 w-full">
      <div
        ref={triggerRef}
        role="progressbar"
        tabIndex={0}
        aria-label={`Detalle del stock en góndola, ${clampedObserved} de ${safeCap}`}
        aria-valuemin={0}
        aria-valuemax={safeCap}
        aria-valuenow={clampedObserved}
        aria-describedby={tooltipOpen ? tooltipId : undefined}
        onPointerEnter={openTooltip}
        onPointerLeave={closeTooltip}
        onFocus={openTooltip}
        onBlur={closeTooltip}
        onClick={(event) => {
          event.stopPropagation();
          if (tooltipOpen) {
            closeTooltip();
          } else {
            openTooltip();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (tooltipOpen) {
              closeTooltip();
            } else {
              openTooltip();
            }
          }
        }}
        className="flex w-full cursor-help flex-col justify-center gap-1.5 rounded py-1 text-left"
      >
        <div
          ref={scrollerRef}
          className={isOverflowing ? "thin-x-scroll w-full pb-1" : "w-full"}
        >
          <span style={gridStyle} aria-hidden="true">
            {units.map((index) => (
              <span
                key={index}
                className={`block rounded-[2px] ${
                  index < clampedObserved ? activeFill : "bg-[var(--surface-sunken)]"
                }`}
              />
            ))}
          </span>
        </div>
        {showCaption ? (
          <span className="text-sm tabular-nums text-[var(--ink-secondary)]">
            <strong className="text-[var(--ink-primary)]">{clampedObserved}</strong>/{safeCap} en sala
          </span>
        ) : null}
      </div>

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
                <span className="tabular-nums text-sm font-bold text-[var(--ink-primary)]">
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
                  <dd className="font-medium text-[var(--ink-primary)]">{clampedObserved} un.</dd>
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
  canDispatch = true,
  emphasis = "secondary",
  onDispatch,
  onCancel,
}: RestockActionProps): ReactElement {
  const isFull = observedStock >= Math.max(1, shelfCapacity);
  const isDisabled = isLoading || !canDispatch;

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
        disabled={isDisabled}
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
        <button type="button" disabled={isDisabled} onClick={onCancel} className="btn btn-quiet">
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
