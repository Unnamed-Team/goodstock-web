import type { CSSProperties, KeyboardEvent, MouseEvent, ReactElement } from "react";
import { Check, PackageCheck } from "lucide-react";
import type { UrgencyLevel } from "../../gen/contracts";
import { useGoodStockStore } from "../../lib/ws_store";

type CellLabelStyle = CSSProperties & {
  "--col-label": string;
};

type UrgencyPresentation = {
  label: string;
  color: string;
};

const clpFormatter = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

const URGENCY_MAP: Record<UrgencyLevel, UrgencyPresentation> = {
  CRITICAL: { label: "Crítica", color: "var(--signal-critical)" },
  HIGH: { label: "Alta", color: "var(--signal-amber)" },
  MEDIUM: { label: "Media", color: "var(--signal-cyan)" },
  LOW: { label: "Baja", color: "var(--ink-secondary)" },
};

function formatClp(value: number): string {
  return clpFormatter.format(value);
}

function cellLabelStyle(label: string): CellLabelStyle {
  return { "--col-label": `"${label}"` };
}

export function PriorityQueue(): ReactElement {
  const tasks = useGoodStockStore((state) => state.tasks);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);
  const selectedTaskId = useGoodStockStore((state) => state.selectedTaskId);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const selectTask = useGoodStockStore((state) => state.selectTask);
  const completeRestock = useGoodStockStore((state) => state.completeRestock);

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    taskId: string,
  ): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectTask(taskId);
    }
  };

  const handleRestockClick = (
    event: MouseEvent<HTMLButtonElement>,
    skuId: string,
  ): void => {
    event.stopPropagation();
    void completeRestock(skuId);
  };

  return (
    <section
      aria-label="Cola de reposición priorizada"
      className="flex flex-col gap-3 rounded-xl border p-4"
      style={{
        backgroundColor: "var(--surface-panel)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold" style={{ color: "var(--ink-primary)" }}>
            Cola de reposición priorizada
          </h2>
          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Ordenada por Causal Basket-at-Risk y costo de recorrido desde trastienda
          </p>
        </div>
        <span
          className="rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium"
          style={{
            backgroundColor: "var(--surface-elevated)",
            borderColor: "var(--border-subtle)",
            color: "var(--ink-secondary)",
          }}
        >
          {tasks.length} {tasks.length === 1 ? "tarea" : "tareas"}
        </span>
      </div>

      {tasks.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center"
          style={{
            backgroundColor: "var(--surface-elevated)",
            borderColor: "var(--border-strong)",
          }}
        >
          <PackageCheck
            className="size-6"
            aria-hidden="true"
            style={{ color: "var(--signal-emerald)" }}
          />
          <p className="max-w-md text-sm" style={{ color: "var(--ink-secondary)" }}>
            Sin tareas urgentes de reposición en este escenario. Usa Hora punta viernes 19:00 para inyectar demanda.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="priority-queue-heading"
          className="ops-table-region rounded-lg border"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <table>
            <caption id="priority-queue-heading" className="sr-only">
              Cola de reposición priorizada por Causal Basket-at-Risk
            </caption>
            <thead>
              <tr>
                <th scope="col" className="px-3 py-2.5 text-xs font-semibold" style={{ color: "var(--ink-secondary)" }}>
                  Prioridad
                </th>
                <th scope="col" className="px-3 py-2.5 text-xs font-semibold" style={{ color: "var(--ink-secondary)" }}>
                  Producto y pasillo
                </th>
                <th scope="col" className="px-3 py-2.5 text-xs font-semibold" style={{ color: "var(--ink-secondary)" }}>
                  Góndola / carros
                </th>
                <th scope="col" className="px-3 py-2.5 text-xs font-semibold" style={{ color: "var(--ink-secondary)" }}>
                  Riesgo canasta
                </th>
                <th scope="col" className="px-3 py-2.5 text-xs font-semibold" style={{ color: "var(--ink-secondary)" }}>
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => {
                const isSelected = task.task_id === selectedTaskId;
                const isRestocking = pendingAction === `restock:${task.sku_id}`;
                const urgency = URGENCY_MAP[task.urgency];
                const stockoutPct = Math.round(task.stockout_probability * 100);
                const companionNames = task.affected_companion_skus.map((sku) => {
                  const product = productsBySku[sku];
                  return product ? product.name : sku;
                });

                return (
                  <tr
                    key={task.task_id}
                    tabIndex={0}
                    aria-selected={isSelected}
                    onClick={() => selectTask(task.task_id)}
                    onKeyDown={(event) => handleRowKeyDown(event, task.task_id)}
                    className="cursor-pointer transition-colors"
                    style={{
                      backgroundColor: isSelected
                        ? "color-mix(in srgb, var(--accent-cobalt) 10%, var(--surface-panel))"
                        : "var(--surface-panel)",
                    }}
                  >
                    <td
                      data-col-label="Prioridad"
                      style={{
                        ...cellLabelStyle("Prioridad"),
                        borderBlockEnd: "1px solid var(--border-subtle)",
                      }}
                      className="px-3 py-3 align-top"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono text-sm font-bold"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          #{task.priority_rank}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-xs font-medium"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${urgency.color} 15%, transparent)`,
                            color: urgency.color,
                          }}
                        >
                          {urgency.label}
                        </span>
                      </div>
                    </td>

                    <th
                      scope="row"
                      className="px-3 py-3 align-top font-normal"
                      style={{
                        borderBlockEnd: "1px solid var(--border-subtle)",
                        backgroundColor: isSelected
                          ? "color-mix(in srgb, var(--accent-cobalt) 10%, var(--surface-panel))"
                          : "var(--surface-panel)",
                      }}
                    >
                      <div className="flex flex-col gap-1">
                        <span
                          className="text-sm font-semibold"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {task.product_name}
                        </span>
                        <span className="text-xs" style={{ color: "var(--ink-secondary)" }}>
                          {task.aisle} · Bahía {task.bay_id} · {task.aisle_distance_m.toFixed(0)} m
                        </span>
                        {companionNames.length > 0 ? (
                          <div className="mt-0.5 flex flex-wrap items-center gap-1">
                            <span className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                              Arrastra:
                            </span>
                            {companionNames.map((name) => (
                              <span
                                key={name}
                                className="rounded px-1.5 py-0.5 text-[11px]"
                                style={{
                                  backgroundColor: "var(--surface-elevated)",
                                  color: "var(--ink-secondary)",
                                }}
                              >
                                {name}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </th>

                    <td
                      data-col-label="Góndola / carros"
                      style={{
                        ...cellLabelStyle("Góndola / carros"),
                        borderBlockEnd: "1px solid var(--border-subtle)",
                      }}
                      className="px-3 py-3 align-top"
                    >
                      <div className="flex flex-col gap-0.5 text-right sm:text-left">
                        <span
                          className="font-mono text-sm font-semibold"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {task.observed_shelf_stock} u. góndola
                        </span>
                        <span className="font-mono text-xs" style={{ color: "var(--ink-secondary)" }}>
                          {task.estimated_cart_stock.toFixed(1)} en carros
                        </span>
                        <span
                          className="font-mono text-xs font-medium"
                          style={{
                            color:
                              stockoutPct >= 70
                                ? "var(--signal-critical)"
                                : stockoutPct >= 40
                                  ? "var(--signal-amber)"
                                  : "var(--ink-secondary)",
                          }}
                        >
                          {stockoutPct}% prob. quiebre
                        </span>
                      </div>
                    </td>

                    <td
                      data-col-label="Riesgo canasta"
                      style={{
                        ...cellLabelStyle("Riesgo canasta"),
                        borderBlockEnd: "1px solid var(--border-subtle)",
                      }}
                      className="px-3 py-3 align-top"
                    >
                      <div className="flex flex-col gap-0.5 text-right sm:text-left">
                        <span
                          className="font-mono text-sm font-bold"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {formatClp(task.total_cbar_clp)}
                        </span>
                        <span className="font-mono text-xs" style={{ color: "var(--ink-secondary)" }}>
                          Directo {formatClp(task.direct_loss_clp)}
                        </span>
                        <span className="font-mono text-xs" style={{ color: "var(--signal-amber)" }}>
                          Cascada {formatClp(task.cascade_loss_clp)}
                        </span>
                      </div>
                    </td>

                    <td
                      data-col-label="Acción"
                      style={{
                        ...cellLabelStyle("Acción"),
                        borderBlockEnd: "1px solid var(--border-subtle)",
                      }}
                      className="px-3 py-3 align-top"
                    >
                      <button
                        type="button"
                        onClick={(event) => handleRestockClick(event, task.sku_id)}
                        disabled={pendingAction !== null}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
                        style={{
                          backgroundColor: "var(--signal-emerald)",
                          color: "#ffffff",
                        }}
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        {isRestocking ? "Registrando..." : "Marcar repuesto"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
