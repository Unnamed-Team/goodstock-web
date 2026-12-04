import { create } from "zustand";
import {
  GoodStockApiError,
  type CheckoutResponse,
  type ProductSpec,
  type ScenarioId,
} from "../services/api_client";
import { postCheckout } from "../services/checkout_service";

export type StorefrontLine = {
  product: ProductSpec;
  quantity: number;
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
  submitOrder: (scenarioId: ScenarioId) => Promise<void>;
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
    set((state) => ({
      items: reduceCart(state.items, { type: "ADD", product, quantity }),
      lastAddedSku: openDrawer ? product.sku_id : state.lastAddedSku,
      checkoutPhase:
        state.checkoutPhase === "submitting" ? "submitting" : "idle",
      checkoutError: null,
      unavailableSkus: state.unavailableSkus.filter(
        (sku) => sku !== product.sku_id,
      ),
      idempotencyKey:
        state.lastOrder !== null && state.checkoutPhase === "error"
          ? crypto.randomUUID()
          : state.idempotencyKey,
    }));
  },

  setQuantity: (skuId: string, quantity: number): void => {
    set((state) => {
      const nextItems = reduceCart(state.items, {
        type: "SET_QTY",
        skuId,
        quantity,
      });
      const removed = !nextItems.some((line) => line.product.sku_id === skuId);
      return {
        items: nextItems,
        lastAddedSku:
          removed && state.lastAddedSku === skuId ? null : state.lastAddedSku,
        checkoutPhase:
          state.checkoutPhase === "submitting" ? "submitting" : "idle",
        checkoutError: null,
        unavailableSkus: state.unavailableSkus.filter((sku) => sku !== skuId),
        idempotencyKey:
          state.lastOrder !== null && state.checkoutPhase === "error"
            ? crypto.randomUUID()
            : state.idempotencyKey,
      };
    });
  },

  removeItem: (skuId: string): void => {
    set((state) => ({
      items: reduceCart(state.items, { type: "REMOVE", skuId }),
      lastAddedSku:
        state.lastAddedSku === skuId ? null : state.lastAddedSku,
      checkoutPhase:
        state.checkoutPhase === "submitting" ? "submitting" : "idle",
      checkoutError: null,
      unavailableSkus: state.unavailableSkus.filter((sku) => sku !== skuId),
      idempotencyKey:
        state.lastOrder !== null && state.checkoutPhase === "error"
          ? crypto.randomUUID()
          : state.idempotencyKey,
    }));
  },

  clearCart: (): void => {
    set((state) => ({
      items: reduceCart(state.items, { type: "CLEAR" }),
      lastAddedSku: null,
      checkoutPhase:
        state.checkoutPhase === "submitting" ? "submitting" : "idle",
      checkoutError: null,
      unavailableSkus: [],
    }));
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
      checkoutError: null,
      unavailableSkus: [],
    });
  },

  submitOrder: async (scenarioId: ScenarioId): Promise<void> => {
    const { items, idempotencyKey, checkoutPhase } = get();
    if (items.length === 0 || checkoutPhase === "submitting") {
      return;
    }

    set({
      checkoutPhase: "submitting",
      checkoutError: null,
      unavailableSkus: [],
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

      const reservedSkus = new Set(
        response.results
          .filter((line) => line.status === "RESERVED")
          .map((line) => line.sku_id),
      );
      const unavailableResults = response.results.filter(
        (line) => line.status !== "RESERVED",
      );
      const unavailableSkus = unavailableResults.map((line) => line.sku_id);

      if (unavailableSkus.length === 0) {
        set({
          items: [],
          idempotencyKey: crypto.randomUUID(),
          checkoutPhase: "completed",
          lastOrder: response,
          checkoutError: null,
          unavailableSkus: [],
        });
        return;
      }

      const nameBySku = new Map(
        items.map((line) => [line.product.sku_id, line.product.name]),
      );
      const unavailableNames = unavailableSkus.map(
        (sku) => nameBySku.get(sku) ?? sku,
      );
      const checkoutError =
        reservedSkus.size > 0
          ? `Se reservaron los productos disponibles, pero no hay stock suficiente para: ${unavailableNames.join(", ")}.`
          : `No hay stock suficiente para: ${unavailableNames.join(", ")}.`;

      set((state) => ({
        items: state.items.filter(
          (line) => !reservedSkus.has(line.product.sku_id),
        ),
        checkoutPhase: "error",
        unavailableSkus,
        lastOrder: response,
        checkoutError,
      }));
    } catch (error: unknown) {
      set({
        checkoutPhase: "error",
        checkoutError: formatCheckoutError(error),
      });
    }
  },
}));
