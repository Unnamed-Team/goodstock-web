import { create } from "zustand";
import { GoodStockApiError, type ProductSpec, type StoreEventPayload } from "../services/api_client";
import { postCheckout } from "../services/checkout_service";
import { postStoreEvent } from "../services/operations_service";

export const SIMULATOR_SCENARIO = "sim_lider";

type ShelfEvent = StoreEventPayload & { event_type: "SHELF_REMOVAL" | "SHELF_RETURN" | "SHELF_REPLENISH" };
type PhysicalLine = { product: ProductSpec; quantity: number };
type Receipt = { id: string; lines: PhysicalLine[] };
type Command =
  | { kind: "shelf"; product: ProductSpec; event: ShelfEvent }
  | { kind: "checkout"; receipt: Receipt }
  | { kind: "reservation"; product: ProductSpec; id: string };
type SimulatorState = {
  cart: PhysicalLine[];
  receipt: Receipt | null;
  command: Command | null;
  busy: boolean;
  notice: string;
  error: string;
  moveProduct: (product: ProductSpec, event: ShelfEvent) => Promise<void>;
  pay: (id: string) => Promise<void>;
  reserve: (product: ProductSpec) => Promise<void>;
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

  moveProduct: async (product, event): Promise<void> => {
    const inCart = get().cart.find((line) => line.product.sku_id === product.sku_id)?.quantity ?? 0;
    if (event.event_type === "SHELF_RETURN" && inCart < event.quantity) {
      return;
    }
    await get().run({ kind: "shelf", product, event });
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

  reserve: async (product): Promise<void> => {
    await get().run({ kind: "reservation", product, id: `sim-online-${crypto.randomUUID()}` });
  },

  run: async (command): Promise<void> => {
    const active = get().command;
    if (get().busy || (active !== null && active !== command)) {
      return;
    }
    set({ command, busy: true, notice: "", error: "" });
    const isCurrent = (): boolean => get().command === command;

    try {
      if (command.kind === "shelf") {
        const response = await postStoreEvent(command.event);
        if (isCurrent()) {
          const { event_type, quantity } = command.event;
          switch (event_type) {
            case "SHELF_REMOVAL":
              set({
                cart: updateCart(get().cart, command.product, quantity),
                notice: response.generated_alert
                  ? "Retiro registrado. El panel recibió una alerta para revisión."
                  : "Retiro detectado por la cámara simulada.",
              });
              break;
            case "SHELF_RETURN":
              set({
                cart: updateCart(get().cart, command.product, -quantity),
                notice: "Devolución detectada por la cámara simulada.",
              });
              break;
            case "SHELF_REPLENISH":
              set({ notice: "Reposición detectada por la cámara simulada." });
              break;
          }
        }
      } else if (command.kind === "reservation") {
        const response = await postCheckout({
          scenario_id: SIMULATOR_SCENARIO,
          items: [{ sku_id: command.product.sku_id, quantity: 1 }],
        }, command.id);
        if (isCurrent()) {
          const result = response.results[0];
          const alternative = result?.rescue_offer;
          set({
            notice: result?.status === "RESERVED"
              ? `Pedido ${response.order_id} reservado. El panel muestra la unidad reservada.`
              : alternative
                ? `Sin disponibilidad para reservar. El motor sugiere ${alternative.substitute_name}.`
                : "Sin disponibilidad para reservar.",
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
          set({ notice: "Caja registró las líneas confirmadas en la boleta simulada." });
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
