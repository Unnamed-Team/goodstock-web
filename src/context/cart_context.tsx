import { createContext, useCallback, useContext, useMemo, useReducer } from "react";
import type { ReactElement, ReactNode } from "react";
import type {
  CartLineItem,
  CheckoutLineResult,
  CheckoutResponse,
  ScenarioId,
} from "../gen/contracts";
import { postAcceptSubstitute, postCheckout } from "../services/checkout_service";

export type CheckoutPhase = "idle" | "submitting" | "rescue_modal" | "completed" | "error";

export type CartState = {
  items: CartLineItem[];
  phase: CheckoutPhase;
  idempotencyKey: string;
  checkoutResponse: CheckoutResponse | null;
  activeRescueLine: CheckoutLineResult | null;
  errorMessage: string | null;
};

export type CartAction =
  | { type: "ADD_ITEM"; skuId: string; quantity?: number }
  | { type: "UPDATE_QTY"; skuId: string; quantity: number }
  | { type: "REMOVE_ITEM"; skuId: string }
  | { type: "CLEAR_CART" }
  | { type: "SUBMIT_START" }
  | { type: "SUBMIT_COMPLETED"; response: CheckoutResponse }
  | { type: "RESCUE_REQUIRED"; response: CheckoutResponse; rescueLine: CheckoutLineResult }
  | { type: "SUBSTITUTE_ACCEPTED"; originalSkuId: string; substituteSkuId: string; quantity: number }
  | { type: "SUBMIT_ERROR"; message: string }
  | { type: "RESET_CHECKOUT" };

type CartContextValue = {
  state: CartState;
  totalItems: number;
  addItem: (skuId: string, quantity?: number) => void;
  updateQuantity: (skuId: string, quantity: number) => void;
  removeItem: (skuId: string) => void;
  clearCart: () => void;
  submitCheckout: (scenarioId: ScenarioId) => Promise<void>;
  acceptRescueSubstitute: (scenarioId: ScenarioId) => Promise<void>;
  resetCheckout: () => void;
};

function createInitialCartState(): CartState {
  return {
    items: [],
    phase: "idle",
    idempotencyKey: crypto.randomUUID(),
    checkoutResponse: null,
    activeRescueLine: null,
    errorMessage: null,
  };
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD_ITEM": {
      const qty = Math.max(1, action.quantity ?? 1);
      const existing = state.items.find((item) => item.sku_id === action.skuId);
      const nextItems =
        existing !== undefined
          ? state.items.map((item) =>
              item.sku_id === action.skuId
                ? { ...item, quantity: item.quantity + qty }
                : item,
            )
          : [...state.items, { sku_id: action.skuId, quantity: qty }];
      return { ...state, items: nextItems, phase: "idle", errorMessage: null };
    }
    case "UPDATE_QTY": {
      if (action.quantity <= 0) {
        return {
          ...state,
          items: state.items.filter((item) => item.sku_id !== action.skuId),
        };
      }
      return {
        ...state,
        items: state.items.map((item) =>
          item.sku_id === action.skuId ? { ...item, quantity: action.quantity } : item,
        ),
      };
    }
    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter((item) => item.sku_id !== action.skuId),
      };
    case "CLEAR_CART":
      return createInitialCartState();
    case "SUBMIT_START":
      return { ...state, phase: "submitting", errorMessage: null };
    case "SUBMIT_COMPLETED":
      return {
        ...state,
        items: [],
        phase: "completed",
        idempotencyKey: crypto.randomUUID(),
        checkoutResponse: action.response,
        activeRescueLine: null,
        errorMessage: null,
      };
    case "RESCUE_REQUIRED":
      return {
        ...state,
        phase: "rescue_modal",
        checkoutResponse: action.response,
        activeRescueLine: action.rescueLine,
        errorMessage: null,
      };
    case "SUBSTITUTE_ACCEPTED": {
      const filtered = state.items.filter(
        (item) => item.sku_id !== action.originalSkuId,
      );
      const existingSub = filtered.find(
        (item) => item.sku_id === action.substituteSkuId,
      );
      const nextItems =
        existingSub !== undefined
          ? filtered.map((item) =>
              item.sku_id === action.substituteSkuId
                ? { ...item, quantity: item.quantity + action.quantity }
                : item,
            )
          : [...filtered, { sku_id: action.substituteSkuId, quantity: action.quantity }];
      return {
        ...state,
        items: nextItems,
        phase: "completed",
        idempotencyKey: crypto.randomUUID(),
        activeRescueLine: null,
        errorMessage: null,
      };
    }
    case "SUBMIT_ERROR":
      return { ...state, phase: "error", errorMessage: action.message };
    case "RESET_CHECKOUT":
      return {
        ...state,
        phase: "idle",
        activeRescueLine: null,
        errorMessage: null,
      };
  }
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }): ReactElement {
  const [state, dispatch] = useReducer(cartReducer, undefined, createInitialCartState);

  const submitCheckout = useCallback(
    async (scenarioId: ScenarioId): Promise<void> => {
      if (state.items.length === 0) {
        return;
      }
      dispatch({ type: "SUBMIT_START" });
      try {
        const response = await postCheckout(
          { scenario_id: scenarioId, items: state.items },
          state.idempotencyKey,
        );
        const rescueLine = response.results.find(
          (line) => line.status === "RESCUE_OFFERED" && line.rescue_offer !== null,
        );
        if (rescueLine !== undefined) {
          dispatch({ type: "RESCUE_REQUIRED", response, rescueLine });
          return;
        }
        dispatch({ type: "SUBMIT_COMPLETED", response });
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "Error al procesar la compra";
        dispatch({ type: "SUBMIT_ERROR", message });
      }
    },
    [state.idempotencyKey, state.items],
  );

  const acceptRescueSubstitute = useCallback(
    async (scenarioId: ScenarioId): Promise<void> => {
      const response = state.checkoutResponse;
      const line = state.activeRescueLine;
      const offer = line?.rescue_offer ?? null;
      if (response === null || line === null || offer === null) {
        return;
      }
      dispatch({ type: "SUBMIT_START" });
      try {
        await postAcceptSubstitute({
          scenario_id: scenarioId,
          order_id: response.order_id,
          original_sku_id: offer.original_sku_id,
          substitute_sku_id: offer.substitute_sku_id,
          quantity: line.requested_qty,
          discounted_price_clp: offer.discounted_price_clp,
        });
        dispatch({
          type: "SUBSTITUTE_ACCEPTED",
          originalSkuId: offer.original_sku_id,
          substituteSkuId: offer.substitute_sku_id,
          quantity: line.requested_qty,
        });
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "Error al aceptar el sustituto";
        dispatch({ type: "SUBMIT_ERROR", message });
      }
    },
    [state.activeRescueLine, state.checkoutResponse],
  );

  const totalItems = useMemo(
    () => state.items.reduce((sum, item) => sum + item.quantity, 0),
    [state.items],
  );

  const value = useMemo(
    (): CartContextValue => ({
      state,
      totalItems,
      addItem: (skuId, quantity) => dispatch({ type: "ADD_ITEM", skuId, quantity }),
      updateQuantity: (skuId, quantity) =>
        dispatch({ type: "UPDATE_QTY", skuId, quantity }),
      removeItem: (skuId) => dispatch({ type: "REMOVE_ITEM", skuId }),
      clearCart: () => dispatch({ type: "CLEAR_CART" }),
      submitCheckout,
      acceptRescueSubstitute,
      resetCheckout: () => dispatch({ type: "RESET_CHECKOUT" }),
    }),
    [acceptRescueSubstitute, state, submitCheckout, totalItems],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (ctx === null) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
