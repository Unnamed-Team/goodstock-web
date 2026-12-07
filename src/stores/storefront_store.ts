import { create } from "zustand";
import {
  GoodStockApiError,
  type CheckoutResponse,
  type ProductSpec,
  type RescueOffer,
  type ScenarioId,
} from "../services/api_client";
import { postAcceptSubstitute, postCheckout } from "../services/checkout_service";

export type StorefrontLine = {
  product: ProductSpec;
  quantity: number;
};

export type ConfirmedOrderLine = {
  skuId: string;
  name: string;
  quantity: number;
  totalClp: number;
  isSubstitute: boolean;
};

export type FulfillmentMode = "pickup" | "delivery";

export type CheckoutPhase = "idle" | "submitting" | "completed" | "error";

export type CartAction =
  | { type: "ADD"; product: ProductSpec; quantity: number }
  | { type: "SET_QTY"; skuId: string; quantity: number }
  | { type: "REMOVE"; skuId: string }
  | { type: "CLEAR" };

export type StorefrontState = {
  items: StorefrontLine[];
  fulfillmentMode: FulfillmentMode;
  selectedCategory: string | null;
  searchQuery: string;
  dealsOnly: boolean;
  activeDetailSku: string | null;
  lastAddedSku: string | null;
  checkoutPhase: CheckoutPhase;
  idempotencyKey: string;
  lastOrder: CheckoutResponse | null;
  confirmedOrderId: string | null;
  confirmedLines: ConfirmedOrderLine[];
  rescueOffersBySku: Record<string, RescueOffer>;
  acceptingSubstituteSku: string | null;
  checkoutError: string | null;
  unavailableSkus: string[];
  addItem: (product: ProductSpec, quantity?: number, openDrawer?: boolean) => void;
  setQuantity: (skuId: string, quantity: number) => void;
  removeItem: (skuId: string) => void;
  clearCart: () => void;
  setFulfillmentMode: (mode: FulfillmentMode) => void;
  setSelectedCategory: (category: string | null) => void;
  setSearchQuery: (query: string) => void;
  setDealsOnly: (enabled: boolean) => void;
  openDetail: (skuId: string) => void;
  closeDetail: () => void;
  closeAddedDrawer: () => void;
  resetOrderFeedback: () => void;
  syncCatalogProducts: (products: ProductSpec[]) => void;
  submitOrder: (scenarioId: ScenarioId) => Promise<void>;
  acceptSubstitute: (originalSkuId: string, scenarioId: ScenarioId) => Promise<void>;
};

export function reduceCart(
  lines: StorefrontLine[],
  action: CartAction,
): StorefrontLine[] {
  if (action.type === "CLEAR") {
    return [];
  }
  if (action.type === "ADD") {
    if (!Number.isFinite(action.quantity)) {
      return lines;
    }
    const qty = Math.floor(action.quantity);
    if (qty <= 0) {
      return lines;
    }
    const existing = lines.find(
      (line) => line.product.sku_id === action.product.sku_id,
    );
    if (existing === undefined) {
      return [...lines, { product: action.product, quantity: qty }];
    }
    return lines.map((line) =>
      line.product.sku_id === action.product.sku_id
        ? { product: action.product, quantity: line.quantity + qty }
        : line,
    );
  }
  if (action.type === "SET_QTY") {
    if (!Number.isFinite(action.quantity)) {
      return lines;
    }
    const qty = Math.floor(action.quantity);
    if (qty <= 0) {
      return lines.filter((line) => line.product.sku_id !== action.skuId);
    }
    const existing = lines.find((line) => line.product.sku_id === action.skuId);
    if (existing === undefined) {
      return lines;
    }
    return lines.map((line) =>
      line.product.sku_id === action.skuId
        ? { product: line.product, quantity: qty }
        : line,
    );
  }
  return lines.filter((line) => line.product.sku_id !== action.skuId);
}

function omitRecordKey<T>(
  record: Record<string, T>,
  keyToRemove: string,
): Record<string, T> {
  const next: Record<string, T> = {};
  for (const [key, value] of Object.entries(record)) {
    if (key !== keyToRemove) {
      next[key] = value;
    }
  }
  return next;
}

function formatCheckoutError(error: unknown): string {
  if (error instanceof GoodStockApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return "No se pudo confirmar tu pedido. Intenta nuevamente.";
}

export const useStorefrontStore = create<StorefrontState>((set, get) => ({
  items: [],
  fulfillmentMode: "delivery",
  selectedCategory: null,
  searchQuery: "",
  dealsOnly: false,
  activeDetailSku: null,
  lastAddedSku: null,
  checkoutPhase: "idle",
  idempotencyKey: crypto.randomUUID(),
  lastOrder: null,
  confirmedOrderId: null,
  confirmedLines: [],
  rescueOffersBySku: {},
  acceptingSubstituteSku: null,
  checkoutError: null,
  unavailableSkus: [],

  addItem: (
    product: ProductSpec,
    quantity = 1,
    openDrawer = true,
  ): void => {
    if (!Number.isFinite(quantity) || Math.floor(quantity) <= 0) {
      return;
    }
    set((state) => {
      const startFreshOrder = state.checkoutPhase === "completed";
      return {
        items: reduceCart(state.items, { type: "ADD", product, quantity }),
        lastAddedSku: openDrawer ? product.sku_id : state.lastAddedSku,
        checkoutPhase:
          state.checkoutPhase === "submitting" ? "submitting" : "idle",
        checkoutError: null,
        confirmedOrderId: startFreshOrder ? null : state.confirmedOrderId,
        confirmedLines: startFreshOrder ? [] : state.confirmedLines,
        rescueOffersBySku: omitRecordKey(
          state.rescueOffersBySku,
          product.sku_id,
        ),
        unavailableSkus: state.unavailableSkus.filter(
          (sku) => sku !== product.sku_id,
        ),
        idempotencyKey:
          state.lastOrder !== null && state.checkoutPhase === "error"
            ? crypto.randomUUID()
            : state.idempotencyKey,
      };
    });
  },

  setQuantity: (skuId: string, quantity: number): void => {
    set((state) => {
      const nextItems = reduceCart(state.items, {
        type: "SET_QTY",
        skuId,
        quantity,
      });
      const removed = !nextItems.some((line) => line.product.sku_id === skuId);
      const completedPartial =
        nextItems.length === 0 && state.confirmedLines.length > 0;
      return {
        items: nextItems,
        lastAddedSku:
          removed && state.lastAddedSku === skuId ? null : state.lastAddedSku,
        checkoutPhase:
          state.checkoutPhase === "submitting"
            ? "submitting"
            : completedPartial
              ? "completed"
              : "idle",
        checkoutError: null,
        rescueOffersBySku: omitRecordKey(state.rescueOffersBySku, skuId),
        unavailableSkus: state.unavailableSkus.filter((sku) => sku !== skuId),
        idempotencyKey:
          completedPartial ||
          (state.lastOrder !== null && state.checkoutPhase === "error")
            ? crypto.randomUUID()
            : state.idempotencyKey,
      };
    });
  },

  removeItem: (skuId: string): void => {
    set((state) => {
      const nextItems = reduceCart(state.items, { type: "REMOVE", skuId });
      const completedPartial =
        nextItems.length === 0 && state.confirmedLines.length > 0;
      return {
        items: nextItems,
        lastAddedSku:
          state.lastAddedSku === skuId ? null : state.lastAddedSku,
        checkoutPhase:
          state.checkoutPhase === "submitting"
            ? "submitting"
            : completedPartial
              ? "completed"
              : "idle",
        checkoutError: null,
        rescueOffersBySku: omitRecordKey(state.rescueOffersBySku, skuId),
        unavailableSkus: state.unavailableSkus.filter((sku) => sku !== skuId),
        idempotencyKey:
          completedPartial ||
          (state.lastOrder !== null && state.checkoutPhase === "error")
            ? crypto.randomUUID()
            : state.idempotencyKey,
      };
    });
  },

  clearCart: (): void => {
    set((state) => {
      const completedPartial = state.confirmedLines.length > 0;
      return {
        items: reduceCart(state.items, { type: "CLEAR" }),
        lastAddedSku: null,
        checkoutPhase:
          state.checkoutPhase === "submitting"
            ? "submitting"
            : completedPartial
              ? "completed"
              : "idle",
        checkoutError: null,
        rescueOffersBySku: {},
        unavailableSkus: [],
        idempotencyKey: completedPartial
          ? crypto.randomUUID()
          : state.idempotencyKey,
      };
    });
  },

  setFulfillmentMode: (mode: FulfillmentMode): void => {
    set({ fulfillmentMode: mode });
  },

  setSelectedCategory: (category: string | null): void => {
    set({ selectedCategory: category });
  },

  setSearchQuery: (query: string): void => {
    set({ searchQuery: query });
  },

  setDealsOnly: (enabled: boolean): void => {
    set({ dealsOnly: enabled });
  },

  openDetail: (skuId: string): void => {
    set({ activeDetailSku: skuId });
  },

  closeDetail: (): void => {
    set({ activeDetailSku: null });
  },

  closeAddedDrawer: (): void => {
    set({ lastAddedSku: null });
  },

  resetOrderFeedback: (): void => {
    set({
      checkoutPhase: "idle",
      lastOrder: null,
      confirmedOrderId: null,
      confirmedLines: [],
      rescueOffersBySku: {},
      acceptingSubstituteSku: null,
      checkoutError: null,
      unavailableSkus: [],
    });
  },

  syncCatalogProducts: (products: ProductSpec[]): void => {
    const bySku = new Map(products.map((product) => [product.sku_id, product]));
    set((state) => {
      const nextItems = state.items
        .map((line) => {
          const fresh = bySku.get(line.product.sku_id);
          return fresh !== undefined ? { ...line, product: fresh } : null;
        })
        .filter((line): line is StorefrontLine => line !== null);
      return {
        items: nextItems,
        activeDetailSku:
          state.activeDetailSku !== null && bySku.has(state.activeDetailSku)
            ? state.activeDetailSku
            : null,
        lastAddedSku:
          state.lastAddedSku !== null && bySku.has(state.lastAddedSku)
            ? state.lastAddedSku
            : null,
      };
    });
  },

  submitOrder: async (scenarioId: ScenarioId): Promise<void> => {
    const { items, idempotencyKey, checkoutPhase, confirmedLines, confirmedOrderId } =
      get();
    if (items.length === 0 || checkoutPhase === "submitting") {
      return;
    }

    const baseConfirmedLines =
      checkoutPhase === "completed" ? [] : confirmedLines;
    const baseOrderId = checkoutPhase === "completed" ? null : confirmedOrderId;

    set({
      checkoutPhase: "submitting",
      checkoutError: null,
      unavailableSkus: [],
      confirmedLines: baseConfirmedLines,
      confirmedOrderId: baseOrderId,
    });

    try {
      const response = await postCheckout(
        {
          scenario_id: scenarioId,
          items: items.map(({ product, quantity }) => ({
            sku_id: product.sku_id,
            quantity,
          })),
        },
        idempotencyKey,
      );

      const productBySku = new Map(
        items.map((line) => [line.product.sku_id, line.product]),
      );

      const newlyConfirmed: ConfirmedOrderLine[] = [];
      const reservedSkus = new Set<string>();
      const nextRescueOffers: Record<string, RescueOffer> = {};
      const unavailableSkus: string[] = [];

      for (const line of response.results) {
        const product = productBySku.get(line.sku_id);
        if (line.status === "RESERVED") {
          reservedSkus.add(line.sku_id);
          newlyConfirmed.push({
            skuId: line.sku_id,
            name: product?.name ?? line.sku_id,
            quantity: line.reserved_qty,
            totalClp: (product?.price_clp ?? 0) * line.reserved_qty,
            isSubstitute: false,
          });
        } else {
          unavailableSkus.push(line.sku_id);
          if (line.rescue_offer !== null) {
            nextRescueOffers[line.sku_id] = line.rescue_offer;
          }
        }
      }

      const mergedConfirmedLines = [...baseConfirmedLines, ...newlyConfirmed];
      const activeOrderId = baseOrderId ?? response.order_id;

      if (unavailableSkus.length === 0) {
        set({
          items: [],
          idempotencyKey: crypto.randomUUID(),
          checkoutPhase: "completed",
          lastOrder: response,
          confirmedOrderId: activeOrderId,
          confirmedLines: mergedConfirmedLines,
          rescueOffersBySku: {},
          checkoutError: null,
          unavailableSkus: [],
        });
        return;
      }

      const unavailableNames = unavailableSkus.map(
        (sku) => productBySku.get(sku)?.name ?? sku,
      );
      const hasRescues = Object.keys(nextRescueOffers).length > 0;
      const rescueHint = hasRescues
        ? " Revisa las alternativas sugeridas abajo o quita los agotados."
        : "";
      const checkoutError =
        mergedConfirmedLines.length > 0
          ? `Se reservaron los productos disponibles, pero faltó stock para: ${unavailableNames.join(", ")}.${rescueHint}`
          : `No hay stock suficiente para: ${unavailableNames.join(", ")}.${rescueHint}`;

      set((state) => ({
        items: state.items.filter(
          (line) => !reservedSkus.has(line.product.sku_id),
        ),
        checkoutPhase: "error",
        unavailableSkus,
        lastOrder: response,
        confirmedOrderId: activeOrderId,
        confirmedLines: mergedConfirmedLines,
        rescueOffersBySku: nextRescueOffers,
        checkoutError,
      }));
    } catch (error: unknown) {
      set({
        checkoutPhase: "error",
        checkoutError: formatCheckoutError(error),
      });
    }
  },

  acceptSubstitute: async (
    originalSkuId: string,
    scenarioId: ScenarioId,
  ): Promise<void> => {
    const state = get();
    const offer = state.rescueOffersBySku[originalSkuId];
    const pendingLine = state.items.find(
      (line) => line.product.sku_id === originalSkuId,
    );
    const orderId =
      state.confirmedOrderId ?? state.lastOrder?.order_id ?? state.idempotencyKey;

    if (
      offer === undefined ||
      pendingLine === undefined ||
      state.acceptingSubstituteSku !== null ||
      state.checkoutPhase === "submitting"
    ) {
      return;
    }

    set({ acceptingSubstituteSku: originalSkuId, checkoutError: null });

    try {
      const response = await postAcceptSubstitute({
        scenario_id: scenarioId,
        order_id: orderId,
        original_sku_id: originalSkuId,
        substitute_sku_id: offer.substitute_sku_id,
        quantity: pendingLine.quantity,
        discounted_price_clp: offer.discounted_price_clp,
      });

      set((current) => {
        const nextItems = current.items.filter(
          (line) => line.product.sku_id !== originalSkuId,
        );
        const nextOffers = omitRecordKey(
          current.rescueOffersBySku,
          originalSkuId,
        );
        const nextUnavailable = current.unavailableSkus.filter(
          (sku) => sku !== originalSkuId,
        );
        const nextConfirmed: ConfirmedOrderLine[] = [
          ...current.confirmedLines,
          {
            skuId: response.substitute_sku_id,
            name: offer.substitute_name,
            quantity: response.reserved_qty,
            totalClp: response.saved_revenue_clp,
            isSubstitute: true,
          },
        ];
        const allResolved = nextItems.length === 0;
        return {
          items: nextItems,
          confirmedOrderId: current.confirmedOrderId ?? response.order_id,
          confirmedLines: nextConfirmed,
          rescueOffersBySku: nextOffers,
          unavailableSkus: nextUnavailable,
          acceptingSubstituteSku: null,
          checkoutPhase: allResolved ? "completed" : "idle",
          checkoutError: null,
          idempotencyKey: allResolved
            ? crypto.randomUUID()
            : current.idempotencyKey,
        };
      });
    } catch (error: unknown) {
      set({
        acceptingSubstituteSku: null,
        checkoutError: formatCheckoutError(error),
      });
    }
  },
}));
