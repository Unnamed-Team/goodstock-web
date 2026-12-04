"use client";

import { useMemo, type ReactElement } from "react";
import { useGoodStockStore } from "../lib/ws_store";

function formatClp(value: number): string {
  return `$${Math.round(value).toLocaleString("es-CL")}`;
}

export function EstadisticasPage(): ReactElement {
  const metrics = useGoodStockStore((state) => state.metrics);
  const metricsHistory = useGoodStockStore((state) => state.metricsHistory);
  const tasks = useGoodStockStore((state) => state.tasks);

  const totalCbarClp = useMemo(
    () => tasks.reduce((sum, task) => sum + task.total_cbar_clp, 0),
    [tasks],
  );

  const chartGeometry = useMemo(() => {
    const width = 640;
    const height = 200;
    const padX = 20;
    const padY = 18;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;

    if (metricsHistory.length === 0) {
      return { width, height, rescuedPath: "", lostPath: "", cbarPath: "", maxVal: 0 };
    }

    const maxVal = Math.max(
      1,
      ...metricsHistory.map((p) =>
        Math.max(p.goodstock_rescued_revenue_clp, p.erp_lost_revenue_clp, p.total_cbar_clp),
      ),
    );

    const buildPath = (extractor: (p: (typeof metricsHistory)[number]) => number): string => {
      return metricsHistory
        .map((point, idx) => {
          const x =
            metricsHistory.length === 1
              ? padX + plotW / 2
              : padX + (idx / (metricsHistory.length - 1)) * plotW;
          const y = padY + plotH - (extractor(point) / maxVal) * plotH;
          return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");
    };

    return {
      width,
      height,
      rescuedPath: buildPath((p) => p.goodstock_rescued_revenue_clp),
      lostPath: buildPath((p) => p.erp_lost_revenue_clp),
      cbarPath: buildPath((p) => p.total_cbar_clp),
      maxVal,
    };
  }, [metricsHistory]);

  const topRiskTasks = useMemo(
    () => [...tasks].sort((a, b) => b.total_cbar_clp - a.total_cbar_clp).slice(0, 8),
    [tasks],
  );

  const kpis = [
    {
      label: "Ingresos rescatados",
      value: formatClp(metrics?.goodstock_rescued_revenue_clp ?? 0),
      sub: `${metrics?.goodstock_rescued_sales ?? 0} ventas convertidas`,
      tone: "text-[var(--brand-green-text)]",
    },
    {
      label: "Pérdida ERP ciega",
      value: formatClp(metrics?.erp_lost_revenue_clp ?? 0),
      sub: `${metrics?.erp_blind_stockouts ?? 0} quiebres ciegos`,
      tone: "text-[var(--signal-critical)]",
    },
    {
      label: "Riesgo CBaR en sala",
      value: formatClp(totalCbarClp),
      sub: "Impacto directo + cascada",
      tone: "text-[var(--signal-amber)]",
    },
    {
      label: "Sobreventas evitadas",
      value: String(metrics?.prevented_online_oversells ?? 0),
      sub: `${metrics?.completed_restocks ?? 0} góndolas completadas`,
      tone: "text-[var(--ink-primary)]",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--ink-primary)]">
          Estadísticas e impacto económico
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Comparativa en vivo ERP tradicional vs GoodStock y riesgo de canasta causal (CBaR).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="flex flex-col gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4"
          >
            <span className="text-xs font-medium text-[var(--ink-secondary)]">{kpi.label}</span>
            <span className={`font-mono text-2xl font-bold tabular-nums ${kpi.tone}`}>
              {kpi.value}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">{kpi.sub}</span>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">
              Evolución temporal de impacto (CLP)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Últimos {metricsHistory.length} snapshots registrados en SQLite · Latencia motor:{" "}
              {metrics !== null ? `${metrics.engine_latency_ms.toFixed(2)} ms` : "—"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--brand-green-text)]">
              <span className="size-2.5 rounded-full bg-[var(--brand-green)]" />
              Rescatado GoodStock
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--signal-critical)]">
              <span className="size-2.5 rounded-full bg-[var(--signal-critical)]" />
              Pérdida ERP
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--signal-amber)]">
              <span className="size-2.5 rounded-full bg-[var(--signal-amber)]" />
              CBaR en riesgo
            </span>
          </div>
        </div>

        {metricsHistory.length === 0 ? (
          <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] text-xs text-[var(--ink-muted)]">
            Sin puntos históricos registrados todavía.
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
            className="h-52 w-full overflow-visible rounded-lg bg-[var(--surface-canvas)] p-2"
            role="img"
            aria-label="Serie temporal de ingresos rescatados, pérdida ERP y CBaR"
          >
            <path
              d={chartGeometry.cbarPath}
              fill="none"
              stroke="var(--signal-amber)"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <path
              d={chartGeometry.lostPath}
              fill="none"
              stroke="var(--signal-critical)"
              strokeWidth="2.25"
            />
            <path
              d={chartGeometry.rescuedPath}
              fill="none"
              stroke="var(--brand-green)"
              strokeWidth="2.5"
            />
          </svg>
        )}
      </section>

      <section className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
        <div className="border-b border-[var(--border-subtle)] px-4 py-3">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            Exposición por SKU (CBaR directo y en cascada)
          </h2>
        </div>
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="px-4 py-2.5 font-semibold">Producto</th>
              <th className="px-3 py-2.5 text-right font-semibold">Prob. quiebre</th>
              <th className="px-3 py-2.5 text-right font-semibold">Pérdida directa</th>
              <th className="px-3 py-2.5 text-right font-semibold">Cascada</th>
              <th className="px-3 py-2.5 text-right font-semibold">Total CBaR</th>
              <th className="px-4 py-2.5 font-semibold">SKUs afectados</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {topRiskTasks.map((task) => (
              <tr key={task.sku_id}>
                <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                  {task.product_name}
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--ink-secondary)]">
                  {Math.round(task.stockout_probability * 100)}%
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--ink-secondary)]">
                  {formatClp(task.direct_loss_clp)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--signal-amber)]">
                  {formatClp(task.cascade_loss_clp)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-[var(--ink-primary)]">
                  {formatClp(task.total_cbar_clp)}
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--ink-muted)]">
                  {task.affected_companion_skus.length > 0
                    ? task.affected_companion_skus.join(", ")
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
