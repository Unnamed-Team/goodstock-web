import { create } from "zustand";
import type { ApiSchemas } from "../services/api_client";
import { postAcceptSubstitute, postCheckout } from "../services/checkout_service";

export type CheckoutPhase = "idle" | "submitting" | "rescue_modal" | "completed" | "error";

export type CartStoreState = {
  items: ApiSchemas["CartLineItem"][];
  phase: CheckoutPhase;
  idempotencyKey: string;
  checkoutResponse: ApiSchemas["CheckoutResponse"] | null;
  activeRescueLine: ApiSchemas["CheckoutLineResult"] | null;
  errorMessage: string | null;
  addItem: (skuId: string, quantity?: number) => void;
  updateQuantity: (skuId: string, quantity: number) => void;
  removeItem: (skuId: string) => void;
  clearCart: () => void;
  submitCheckout: (scenarioId: ApiSchemas["ScenarioId"]) => Promise<void>;
  acceptRescueSubstitute: (scenarioId: ApiSchemas["ScenarioId"]) => Promise<void>;
  resetCheckout: () => void;
};

export const useCartStore = create<CartStoreState>((set, get) => ({
  items: [],
  phase: "idle",
  idempotencyKey: crypto.randomUUID(),
  checkoutResponse: null,
  activeRescueLine: null,
  errorMessage: null,

  addItem: (skuId: string, quantity = 1): void => {
    const qty = Math.max(1, quantity);
    set((state) => {
      const existing = state.items.find((item) => item.sku_id === skuId);
      const nextItems =
        existing !== undefined
          ? state.items.map((item) =>
              item.sku_id === skuId ? { ...item, quantity: item.quantity + qty } : item,
            )
          : [...state.items, { sku_id: skuId, quantity: qty }];
      return { items: nextItems, phase: "idle", errorMessage: null };
    });
  },

  updateQuantity: (skuId: string, quantity: number): void => {
    set((state) => ({
      items:
        quantity <= 0
          ? state.items.filter((item) => item.sku_id !== skuId)
          : state.items.map((item) => (item.sku_id === skuId ? { ...item, quantity } : item)),
    }));
  },

  removeItem: (skuId: string): void => {
    set((state) => ({
      items: state.items.filter((item) => item.sku_id !== skuId),
    }));
  },

  clearCart: (): void => {
    set({
      items: [],
      phase: "idle",
      idempotencyKey: crypto.randomUUID(),
      checkoutResponse: null,
      activeRescueLine: null,
      errorMessage: null,
    });
  },

  submitCheckout: async (scenarioId: ApiSchemas["ScenarioId"]): Promise<void> => {
    const { items, idempotencyKey } = get();
    if (items.length === 0) {
      return;
    }
    set({ phase: "submitting", errorMessage: null });
    try {
      const response = await postCheckout({ scenario_id: scenarioId, items }, idempotencyKey);
      const rescueLine = response.results.find(
        (line) => line.status === "RESCUE_OFFERED" && line.rescue_offer !== null,
      );
      if (rescueLine !== undefined) {
        set({
          phase: "rescue_modal",
          checkoutResponse: response,
          activeRescueLine: rescueLine,
          errorMessage: null,
        });
        return;
      }
      set({
        items: [],
        phase: "completed",
        idempotencyKey: crypto.randomUUID(),
        checkoutResponse: response,
        activeRescueLine: null,
        errorMessage: null,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Error al procesar la compra";
      set({ phase: "error", errorMessage: message });
    }
  },

  acceptRescueSubstitute: async (scenarioId: ApiSchemas["ScenarioId"]): Promise<void> => {
    const { checkoutResponse, activeRescueLine } = get();
    const offer = activeRescueLine?.rescue_offer ?? null;
    if (checkoutResponse === null || activeRescueLine === null || offer === null) {
      return;
    }
    set({ phase: "submitting", errorMessage: null });
    try {
      await postAcceptSubstitute({
        scenario_id: scenarioId,
        order_id: checkoutResponse.order_id,
        original_sku_id: offer.original_sku_id,
        substitute_sku_id: offer.substitute_sku_id,
        quantity: activeRescueLine.requested_qty,
        discounted_price_clp: offer.discounted_price_clp,
      });
      set((state) => {
        const filtered = state.items.filter((item) => item.sku_id !== offer.original_sku_id);
        const existingSub = filtered.find((item) => item.sku_id === offer.substitute_sku_id);
        const nextItems =
          existingSub !== undefined
            ? filtered.map((item) =>
                item.sku_id === offer.substitute_sku_id
                  ? { ...item, quantity: item.quantity + activeRescueLine.requested_qty }
                  : item,
              )
            : [
                ...filtered,
                { sku_id: offer.substitute_sku_id, quantity: activeRescueLine.requested_qty },
              ];
        return {
          items: nextItems,
          phase: "completed",
          idempotencyKey: crypto.randomUUID(),
          activeRescueLine: null,
          errorMessage: null,
        };
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Error al aceptar el sustituto";
      set({ phase: "error", errorMessage: message });
    }
  },

  resetCheckout: (): void => {
    set({ phase: "idle", activeRescueLine: null, errorMessage: null });
  },
}));
