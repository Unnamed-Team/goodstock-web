import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { AlertTriangle, Box } from "lucide-react";
import {
  createEnvironment,
  MAX_UNITS,
} from "../../../prototypes/environment-3d/src/environment";
import type {
  BayStatus,
  EnvironmentHandle,
  EnvironmentProduct,
  Quantities,
  Shape,
} from "../../../prototypes/environment-3d/src/environment";
import type {
  ProductSpec,
  ReconciliationAlert,
  SkuInventoryState,
} from "../../gen/contracts";
import { useGoodStockStore } from "../../lib/ws_store";

type CategoryVisualPreset = {
  color: string;
  acento: string;
  forma: Shape;
  tamano: { ancho: number; alto: number; fondo: number };
};

const MAX_DISPLAY_BAYS = 6;

const PRESET_PANADERIA: CategoryVisualPreset = {
  color: "#F2B84B",
  acento: "#B4691E",
  forma: "caja-ancha",
  tamano: { ancho: 0.34, alto: 0.24, fondo: 0.28 },
};

const PRESET_CECINAS: CategoryVisualPreset = {
  color: "#E86F5C",
  acento: "#9E2A2B",
  forma: "caja-ancha",
  tamano: { ancho: 0.34, alto: 0.22, fondo: 0.28 },
};

const PRESET_VERDURAS: CategoryVisualPreset = {
  color: "#4CAF6E",
  acento: "#226B3E",
  forma: "caja-ancha",
  tamano: { ancho: 0.34, alto: 0.24, fondo: 0.28 },
};

const PRESET_DESPENSA: CategoryVisualPreset = {
  color: "#2E6BE6",
  acento: "#1B3F8B",
  forma: "caja-alta",
  tamano: { ancho: 0.26, alto: 0.48, fondo: 0.26 },
};

const PRESET_LACTEOS: CategoryVisualPreset = {
  color: "#EBF4FF",
  acento: "#3898EC",
  forma: "caja-alta",
  tamano: { ancho: 0.26, alto: 0.5, fondo: 0.26 },
};

const PRESET_BEBIDAS: CategoryVisualPreset = {
  color: "#C42838",
  acento: "#F4F1EA",
  forma: "cilindro",
  tamano: { ancho: 0.26, alto: 0.56, fondo: 0.26 },
};

const PRESET_DEFAULT: CategoryVisualPreset = {
  color: "#64748B",
  acento: "#334155",
  forma: "caja-alta",
  tamano: { ancho: 0.28, alto: 0.42, fondo: 0.26 },
};

function normalizeCategory(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function resolveCategoryPreset(category: string): CategoryVisualPreset {
  const normalized = normalizeCategory(category);
  if (normalized.includes("panad") || normalized.includes("pan")) {
    return PRESET_PANADERIA;
  }
  if (normalized.includes("cecin") || normalized.includes("fiamb") || normalized.includes("carn")) {
    return PRESET_CECINAS;
  }
  if (normalized.includes("verdur") || normalized.includes("frut") || normalized.includes("veg")) {
    return PRESET_VERDURAS;
  }
  if (normalized.includes("despen") || normalized.includes("abarr") || normalized.includes("sals")) {
    return PRESET_DESPENSA;
  }
  if (normalized.includes("lact") || normalized.includes("lech") || normalized.includes("ques")) {
    return PRESET_LACTEOS;
  }
  if (normalized.includes("bebid") || normalized.includes("jugo") || normalized.includes("agua")) {
    return PRESET_BEBIDAS;
  }
  return PRESET_DEFAULT;
}

function buildShortName(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => word.length > 0);
  if (words.length === 0) {
    return "SKU";
  }
  const combined = words.slice(0, 2).join(" ");
  if (combined.length <= 14) {
    return combined;
  }
  return `${combined.slice(0, 13)}…`;
}

function selectRepresentativeProducts(products: readonly ProductSpec[]): ProductSpec[] {
  const selected: ProductSpec[] = [];
  const seenBays = new Set<string>();
  const seenSkus = new Set<string>();

  for (const product of products) {
    if (selected.length >= MAX_DISPLAY_BAYS) {
      break;
    }
    if (!seenBays.has(product.bay_id)) {
      seenBays.add(product.bay_id);
      seenSkus.add(product.sku_id);
      selected.push(product);
    }
  }

  if (selected.length < MAX_DISPLAY_BAYS) {
    for (const product of products) {
      if (selected.length >= MAX_DISPLAY_BAYS) {
        break;
      }
      if (!seenSkus.has(product.sku_id)) {
        seenSkus.add(product.sku_id);
        selected.push(product);
      }
    }
  }

  return selected;
}

function toEnvironmentProduct(product: ProductSpec): EnvironmentProduct {
  const preset = resolveCategoryPreset(product.category);
  return {
    sku: product.sku_id,
    nombreCorto: buildShortName(product.name),
    color: preset.color,
    acento: preset.acento,
    forma: preset.forma,
    tamano: preset.tamano,
  };
}

function scaleObservedCount(
  observedStock: number,
  shelfCapacity: number,
): number {
  if (observedStock <= 0) {
    return 0;
  }
  const ratio = observedStock / Math.max(1, shelfCapacity);
  const scaled = Math.round(ratio * MAX_UNITS);
  return Math.max(1, Math.min(MAX_UNITS, scaled));
}

function resolveBayStatus(
  product: ProductSpec,
  state: SkuInventoryState | undefined,
  alerts: readonly ReconciliationAlert[],
): BayStatus {
  const hasPendingReview = alerts.some(
    (alert) =>
      alert.status === "PENDING_REVIEW" &&
      (alert.sku_id === product.sku_id || alert.bay_id === product.bay_id),
  );
  if (hasPendingReview) {
    return "review";
  }
  if (!state) {
    return "ok";
  }
  if (state.observed_shelf_stock <= 2 || state.stockout_probability >= 0.75) {
    return "empty";
  }
  if (
    state.stockout_probability >= 0.35 ||
    state.observed_shelf_stock <= Math.ceil(product.shelf_capacity * 0.35)
  ) {
    return "low";
  }
  return "ok";
}

function formatErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return "No se pudo inicializar el contexto WebGL del gemelo 3D.";
}

export function IsometricStoreCanvas(): ReactElement {
  const products = useGoodStockStore((state) => state.products);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);
  const tasks = useGoodStockStore((state) => state.tasks);
  const alerts = useGoodStockStore((state) => state.alerts);
  const selectedTaskId = useGoodStockStore((state) => state.selectedTaskId);
  const selectedBayId = useGoodStockStore((state) => state.selectedBayId);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const environmentRef = useRef<EnvironmentHandle | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const displayProducts = useMemo(
    () => selectRepresentativeProducts(products),
    [products],
  );

  const catalog = useMemo(
    () => displayProducts.map(toEnvironmentProduct),
    [displayProducts],
  );

  const catalogSignature = useMemo(
    () => catalog.map((item) => item.sku).join("|"),
    [catalog],
  );

  const initialQuantitiesRef = useRef<Quantities>({});
  initialQuantitiesRef.current = useMemo(() => {
    const next: Record<string, number> = {};
    for (const product of displayProducts) {
      const state = inventoryBySku[product.sku_id];
      const observed = state?.observed_shelf_stock ?? product.initial_stock;
      next[product.sku_id] = scaleObservedCount(observed, product.shelf_capacity);
    }
    return next;
  }, [displayProducts, inventoryBySku]);

  useEffect(() => {
    const host = containerRef.current;
    if (!host || catalog.length === 0) {
      return undefined;
    }

    setWebglError(null);
    let environment: EnvironmentHandle | null = null;

    try {
      environment = createEnvironment({
        catalog,
        quantities: initialQuantitiesRef.current,
        storeName: "GoodStock · Lider Express",
      });
      environment.mount(host);
      environmentRef.current = environment;
    } catch (error: unknown) {
      if (environment !== null) {
        try {
          environment.dispose();
        } catch {
          environmentRef.current = null;
        }
      }
      environmentRef.current = null;
      setWebglError(formatErrorMessage(error));
      return undefined;
    }

    return () => {
      if (environmentRef.current === environment) {
        environmentRef.current = null;
      }
      environment?.dispose();
    };
  }, [catalogSignature, catalog]);

  useEffect(() => {
    const environment = environmentRef.current;
    if (!environment || displayProducts.length === 0) {
      return;
    }

    for (const product of displayProducts) {
      const state = inventoryBySku[product.sku_id];
      const observed = state?.observed_shelf_stock ?? product.initial_stock;
      environment.setObservedCount(
        product.sku_id,
        scaleObservedCount(observed, product.shelf_capacity),
      );
      environment.setBayStatus(
        product.sku_id,
        resolveBayStatus(product, state, alerts),
      );
      if (state) {
        environment.setBayLabel(
          product.sku_id,
          `${state.observed_shelf_stock} gón · ${state.pending_removals} car`,
        );
      } else {
        environment.setBayLabel(product.sku_id, null);
      }
    }

    const selectedTask =
      selectedTaskId !== null
        ? tasks.find((task) => task.task_id === selectedTaskId)
        : undefined;

    let activeSku: string | null = null;
    if (selectedTask) {
      const directMatch = displayProducts.find(
        (product) => product.sku_id === selectedTask.sku_id,
      );
      if (directMatch) {
        activeSku = directMatch.sku_id;
      } else {
        const bayMatch = displayProducts.find(
          (product) => product.bay_id === selectedTask.bay_id,
        );
        activeSku = bayMatch?.sku_id ?? null;
      }
    } else if (selectedBayId !== null) {
      const bayMatch = displayProducts.find(
        (product) => product.bay_id === selectedBayId,
      );
      activeSku = bayMatch?.sku_id ?? null;
    }

    environment.setHighlightedBay(activeSku);
    const anchors = environment.getAnchors();
    environment.setCameraTarget(
      activeSku !== null ? (anchors[activeSku] ?? null) : null,
    );
  }, [
    displayProducts,
    inventoryBySku,
    tasks,
    alerts,
    selectedTaskId,
    selectedBayId,
    catalogSignature,
  ]);

  if (catalog.length === 0) {
    return (
      <div className="relative flex h-[320px] w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-sunken)] px-4 text-center sm:h-[360px]">
        <Box className="h-5 w-5 text-[var(--ink-muted)]" />
        <p className="text-xs font-medium text-[var(--ink-secondary)]">
          Sincronizando catálogo de góndolas 3D...
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[320px] w-full overflow-hidden rounded-xl bg-[var(--surface-sunken)] sm:h-[360px]">
      <div
        ref={containerRef}
        aria-label="Entorno 3D isométrico de tienda GoodStock"
        className="h-full w-full"
      />
      {webglError !== null ? (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--surface-sunken)]/95 p-6 text-center"
        >
          <AlertTriangle className="h-5 w-5 text-[var(--signal-amber)]" />
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Vista 3D WebGL no disponible en este navegador
          </p>
          <p className="max-w-sm text-xs text-[var(--ink-muted)]">
            {webglError} Cambia a &ldquo;Plano técnico&rdquo; para inspeccionar pasillos y rutas en modo 2D.
          </p>
        </div>
      ) : (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-panel)]/85 px-2.5 py-1 font-mono text-[10px] text-[var(--ink-secondary)] backdrop-blur-xs">
          <span>Rueda: zoom</span>
          <span>·</span>
          <span>{catalog.length} bahías activas</span>
        </div>
      )}
    </div>
  );
}
