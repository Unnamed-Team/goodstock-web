import { create } from "zustand";
import { GoodStockApiError, type ProductSpec, type StoreEventPayload } from "../services/api_client";
import { postStoreEvent } from "../services/operations_service";

export const SIMULATOR_SCENARIO = "sim_lider";

type PhysicalLine = { product: ProductSpec; quantity: number };
type Receipt = { id: string; lines: PhysicalLine[] };
type Command =
  | { kind: "add"; product: ProductSpec; event: StoreEventPayload }
  | { kind: "checkout"; receipt: Receipt };
type SimulatorState = {
  cart: PhysicalLine[];
  receipt: Receipt | null;
  command: Command | null;
  busy: boolean;
  notice: string;
  error: string;
  addProduct: (product: ProductSpec, eventId: string, cameraId: string) => Promise<void>;
  pay: (id: string) => Promise<void>;
  run: (command: Command) => Promise<void>;
  retry: () => Promise<void>;
  reset: () => void;
};

function updateCart(lines: PhysicalLine[], product: ProductSpec, change: number): PhysicalLine[] {
  const existing = lines.find((line) => line.product.sku_id === product.sku_id);
  if (existing === undefined) {
    return change > 0 ? [...lines, { product, quantity: change }] : lines;
  }
  const quantity = existing.quantity + change;
  return quantity <= 0
    ? lines.filter((line) => line !== existing)
    : lines.map((line) => line === existing ? { product, quantity } : line);
}

function isDefinitiveRejection(error: unknown): error is GoodStockApiError {
  return error instanceof GoodStockApiError && error.status >= 400 && error.status < 500
    && error.status !== 408 && error.status !== 429;
}

export const useStoreSimulator = create<SimulatorState>((set, get) => ({
  cart: [],
  receipt: null,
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
    set({ command, busy: true, notice: "", error: "" });
    const isCurrent = (): boolean => get().command === command;

    try {
      if (command.kind === "add") {
        await postStoreEvent(command.event);
        if (isCurrent()) {
          set({
            cart: updateCart(get().cart, command.product, command.event.quantity),
            receipt: null,
            notice: `${command.product.name} se agregó al carrito.`,
          });
        }
      } else {
        const { id, lines } = command.receipt;
        const rejected: string[] = [];
        for (const line of lines) {
          const skuId = line.product.sku_id;
          if (get().receipt?.id === id && get().receipt?.lines.some((item) => item.product.sku_id === skuId)) {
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
            cart: updateCart(get().cart, line.product, -line.quantity),
            receipt: { id, lines: [...(previous?.id === id ? previous.lines : []), line] },
          });
        }
        if (get().receipt?.id === id) {
          set({ notice: "Compra confirmada." });
        }
        if (rejected.length > 0) {
          set({ error: `Caja rechazó estas líneas y siguen en el carrito: ${rejected.join(", ")}.` });
        }
      }
      if (isCurrent()) {
        set({ command: null });
      }
    } catch (error: unknown) {
      if (isCurrent()) {
        if (isDefinitiveRejection(error)) {
          set({ command: null, error: error.message });
        } else {
          set({ error: "La operación quedó sin confirmar. Reintenta para consultar el resultado con el mismo identificador." });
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
    set({ cart: [], receipt: null, command: null, busy: false, notice: "", error: "" });
  },
}));
