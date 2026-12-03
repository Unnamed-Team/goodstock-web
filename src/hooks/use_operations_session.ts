import { useEffect } from "react";
import { useGoodStockStore } from "../lib/ws_store";

export function useOperationsSession(): void {
  const initialize = useGoodStockStore((state) => state.initialize);
  const disconnect = useGoodStockStore((state) => state.disconnect);

  useEffect(() => {
    void initialize();
    return (): void => {
      disconnect();
    };
  }, [initialize, disconnect]);
}
