import { create } from "zustand";
import { GoodStockApiError, type ProductSpec, type StoreEventPayload } from "../services/api_client";
import { postStoreEvent } from "../services/operations_service";

export const SIMULATOR_SCENARIO = "sim_lider";

export type PhysicalLine = { product: ProductSpec; quantity: number };
export type Receipt = { id: string; lines: PhysicalLine[] };
export type SimulatorStatus = "idle" | "pending" | "confirmed" | "error";

type CartAction =
  | { type: "ADD"; product: ProductSpec; quantity: number }
  | { type: "REMOVE"; skuId: string; quantity: number }
  | { type: "CLEAR" };

type Command =
  | { kind: "add"; product: ProductSpec; event: StoreEventPayload }
  | { kind: "return"; product: ProductSpec; event: StoreEventPayload }
  | { kind: "clear"; id: string; lines: PhysicalLine[]; cameraByBay: Record<string, string>; returnedSkus: string[] }
  | { kind: "checkout"; receipt: Receipt };

type SimulatorState = {
  cart: PhysicalLine[];
  receipt: Receipt | null;
  status: SimulatorStatus;
  command: Command | null;
  busy: boolean;
  notice: string;
  error: string;
  addProduct: (product: ProductSpec, eventId: string, cameraId: string) => Promise<void>;
  removeProduct: (product: ProductSpec, eventId: string, cameraId: string, quantity?: number) => Promise<void>;
  clearCart: (id: string, cameraByBay: Record<string, string>) => Promise<void>;
  pay: (id: string) => Promise<void>;
  run: (command: Command) => Promise<void>;
  retry: () => Promise<void>;
  reset: () => void;
};

function reduceCart(lines: PhysicalLine[], action: CartAction): PhysicalLine[] {
  if (action.type === "CLEAR") {
    return [];
  }
  if (action.type === "ADD") {
    if (action.quantity <= 0) {
      return lines;
    }
    const existing = lines.find((line) => line.product.sku_id === action.product.sku_id);
    if (existing === undefined) {
      return [...lines, { product: action.product, quantity: action.quantity }];
    }
    return lines.map((line) =>
      line === existing ? { product: line.product, quantity: line.quantity + action.quantity } : line,
    );
  }
  const existing = lines.find((line) => line.product.sku_id === action.skuId);
  if (existing === undefined || action.quantity <= 0) {
    return lines;
  }
  const nextQuantity = existing.quantity - action.quantity;
  return nextQuantity <= 0
    ? lines.filter((line) => line !== existing)
    : lines.map((line) => (line === existing ? { product: line.product, quantity: nextQuantity } : line));
}

function isDefinitiveRejection(error: unknown): error is GoodStockApiError {
  return (
    error instanceof GoodStockApiError &&
    error.status >= 400 &&
    error.status < 500 &&
    error.status !== 408 &&
    error.status !== 429
  );
}

export const useStoreSimulator = create<SimulatorState>((set, get) => ({
  cart: [],
  receipt: null,
  status: "idle",
  command: null,
  busy: false,
  notice: "",
  error: "",

  addProduct: async (product, eventId, cameraId): Promise<void> => {
    await get().run({
      kind: "add",
      product,
      event: {
        event_id: `sim-vision-${eventId}`,
        scenario_id: SIMULATOR_SCENARIO,
        sku_id: product.sku_id,
        event_type: "SHELF_REMOVAL",
        quantity: 1,
        camera_id: cameraId,
      },
    });
  },

  removeProduct: async (product, eventId, cameraId, quantity = 1): Promise<void> => {
    const existing = get().cart.find((line) => line.product.sku_id === product.sku_id);
    if (existing === undefined) {
      return;
    }
    const returnQty = Math.min(existing.quantity, Math.max(1, quantity));
    await get().run({
      kind: "return",
      product,
      event: {
        event_id: `sim-return-${eventId}`,
        scenario_id: SIMULATOR_SCENARIO,
        sku_id: product.sku_id,
        event_type: "SHELF_RETURN",
        quantity: returnQty,
        camera_id: cameraId,
      },
    });
  },

  clearCart: async (id, cameraByBay): Promise<void> => {
    const { cart } = get();
    if (cart.length === 0) {
      return;
    }
    await get().run({
      kind: "clear",
      id: `sim-clear-${id}`,
      lines: [...cart],
      cameraByBay,
      returnedSkus: [],
    });
  },

  pay: async (id): Promise<void> => {
    const { cart } = get();
    if (cart.length > 0) {
      await get().run({
        kind: "checkout",
        receipt: { id: `sim-pos-${id}`, lines: cart },
      });
    }
  },

  run: async (command): Promise<void> => {
    const active = get().command;
    if (get().busy || (active !== null && active !== command)) {
      return;
    }
    set({ command, status: "pending", busy: true, notice: "", error: "" });
    const isCurrent = (): boolean => get().command === command;

    try {
      if (command.kind === "add") {
        await postStoreEvent(command.event);
        if (isCurrent()) {
          set({
            cart: reduceCart(get().cart, {
              type: "ADD",
              product: command.product,
              quantity: command.event.quantity,
            }),
            receipt: null,
            status: "confirmed",
            notice: `${command.product.name} se agregó al carrito.`,
          });
        }
      } else if (command.kind === "return") {
        await postStoreEvent(command.event);
        if (isCurrent()) {
          set({
            cart: reduceCart(get().cart, {
              type: "REMOVE",
              skuId: command.product.sku_id,
              quantity: command.event.quantity,
            }),
            status: "confirmed",
            notice: `${command.product.name} volvió a la góndola.`,
          });
        }
      } else if (command.kind === "clear") {
        const rejected: string[] = [];
        for (const line of command.lines) {
          const skuId = line.product.sku_id;
          if (command.returnedSkus.includes(skuId)) {
            continue;
          }
          const cameraId = command.cameraByBay[line.product.bay_id];
          try {
            await postStoreEvent({
              event_id: `${command.id}:${skuId}`,
              scenario_id: SIMULATOR_SCENARIO,
              sku_id: skuId,
              event_type: "SHELF_RETURN",
              quantity: line.quantity,
              camera_id: cameraId ?? null,
            });
          } catch (error: unknown) {
            if (!isDefinitiveRejection(error)) {
              throw error;
            }
            rejected.push(line.product.name);
            if (!isCurrent()) {
              return;
            }
            continue;
          }
          if (!isCurrent()) {
            return;
          }
          command.returnedSkus.push(skuId);
          set({
            cart: reduceCart(get().cart, {
              type: "REMOVE",
              skuId,
              quantity: line.quantity,
            }),
          });
        }
        if (isCurrent()) {
          if (rejected.length > 0) {
            set({
              status: "error",
              error: `No se pudieron devolver estas líneas: ${rejected.join(", ")}.`,
            });
          } else {
            set({
              status: "confirmed",
              notice: "Todos los productos volvieron a la góndola.",
            });
          }
        }
      } else {
        const { id, lines } = command.receipt;
        const rejected: string[] = [];
        for (const line of lines) {
          const skuId = line.product.sku_id;
          if (
            get().receipt?.id === id &&
            get().receipt?.lines.some((item) => item.product.sku_id === skuId)
          ) {
            continue;
          }
          try {
            await postStoreEvent({
              event_id: `${id}:${skuId}`,
              scenario_id: SIMULATOR_SCENARIO,
              sku_id: skuId,
              event_type: "POS_SALE",
              quantity: line.quantity,
            });
          } catch (error: unknown) {
            if (!isDefinitiveRejection(error)) {
              throw error;
            }
            rejected.push(line.product.name);
            if (!isCurrent()) {
              return;
            }
            continue;
          }
          if (!isCurrent()) {
            return;
          }
          const previous = get().receipt;
          set({
            cart: reduceCart(get().cart, {
              type: "REMOVE",
              skuId,
              quantity: line.quantity,
            }),
            receipt: { id, lines: [...(previous?.id === id ? previous.lines : []), line] },
          });
        }
        if (isCurrent()) {
          if (rejected.length > 0) {
            set({
              status: "error",
              notice: get().receipt?.id === id ? "Compra parcialmente confirmada." : "",
              error: `Caja rechazó estas líneas y siguen en el carrito: ${rejected.join(", ")}.`,
            });
          } else if (get().receipt?.id === id) {
            set({
              status: "confirmed",
              notice: "Compra confirmada.",
            });
          }
        }
      }
      if (isCurrent()) {
        set({ command: null });
      }
    } catch (error: unknown) {
      if (isCurrent()) {
        if (isDefinitiveRejection(error)) {
          set({ command: null, status: "error", error: error.message });
        } else {
          set({
            status: "error",
            error: "La operación quedó sin confirmar. Reintenta para consultar el resultado con el mismo identificador.",
          });
        }
      }
    } finally {
      if (get().command === null || isCurrent()) {
        set({ busy: false });
      }
    }
  },

  retry: async (): Promise<void> => {
    const { command } = get();
    if (command !== null) {
      await get().run(command);
    }
  },

  reset: (): void => {
    set({
      cart: [],
      receipt: null,
      status: "idle",
      command: null,
      busy: false,
      notice: "",
      error: "",
    });
  },
}));
