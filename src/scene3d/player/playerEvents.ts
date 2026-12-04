export type PlayerEventType =
  | 'PRODUCT_REMOVED'
  | 'PRODUCT_RETURNED'
  | 'PRODUCT_RESTOCKED'
  | 'CHECKOUT_REQUESTED';

export type PlayerEvent = {
  id: string;
  type: PlayerEventType;
  sku: string | null;
  quantity: number;
  timestamp: string;
};

type Listener = (event: PlayerEvent) => void;
const listeners = new Set<Listener>();

export function emitPlayerEvent(
  type: PlayerEventType,
  sku: string | null,
  quantity = 1,
): PlayerEvent {
  const event: PlayerEvent = {
    id: crypto.randomUUID(),
    type,
    sku,
    quantity,
    timestamp: new Date().toISOString(),
  };
  for (const listener of listeners) listener(event);
  return event;
}

/** El compañero 3 se suscribe aquí para enviar los eventos al backend. */
export function onPlayerEvent(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
