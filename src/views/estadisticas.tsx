"use client";

import { useMemo, type ReactElement } from "react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ImpactChart } from "../components/ops_dashboard/impact_chart";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";

function formatClp(value: number): string {
  return `$${Math.round(value).toLocaleString("es-CL")}`;
}

export function EstadisticasPage(): ReactElement {
  const metrics = useGoodStockStore((state) => state.metrics);
  const metricsHistory = useGoodStockStore((state) => state.metricsHistory);
  const tasks = useGoodStockStore((state) => state.tasks);
  const productsBySku = useGoodStockStore((state) => state.productsBySku);

  const totalCbarClp = useMemo(
    () => tasks.reduce((sum, task) => sum + task.total_cbar_clp, 0),
    [tasks],
  );

  const topRiskTasks = useMemo(
    () => [...tasks].sort((a, b) => b.total_cbar_clp - a.total_cbar_clp).slice(0, 8),
    [tasks],
  );

  const details = [
    {
      label: "Ventas rescatadas",
      value: formatClp(metrics?.goodstock_rescued_revenue_clp ?? 0),
      sub: `${metrics?.goodstock_rescued_sales ?? 0} ventas recuperadas`,
    },
    {
      label: "Pérdidas sin registro",
      value: formatClp(metrics?.erp_lost_revenue_clp ?? 0),
      sub: `${metrics?.erp_blind_stockouts ?? 0} quiebres no detectados`,
    },
    {
      label: "Sobreventas evitadas",
      value: String(metrics?.prevented_online_oversells ?? 0),
      sub: `${metrics?.completed_restocks ?? 0} góndolas completadas`,
    },
  ];

  const companionNames = (skus: string[]): string =>
    skus.length > 0 ? skus.map((sku) => productsBySku[sku]?.name ?? sku).join(", ") : "Ninguno";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Estadísticas</h1>
        <p className="text-[var(--ink-secondary)]">
          Cuánta plata está en juego y qué se ha recuperado.
        </p>
      </div>

      <section
        aria-label="Resumen"
        className="grid overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
      >
        <div className="flex flex-col justify-center gap-2 bg-[var(--attention)] p-5 text-[var(--attention-ink)]">
          <h2 className="text-base font-bold">Ventas en riesgo en sala</h2>
          <p className="font-figure text-5xl leading-none sm:text-6xl">
            {formatClp(totalCbarClp)}
          </p>
          {totalCbarClp > 0 ? (
            <div className="mt-1 flex flex-col gap-1.5">
              <p className="text-sm leading-snug">
                Hay quiebres en sala afectando estas ventas. Atiende las reposiciones para solucionarlos.
              </p>
              <Link
                href={APP_ROUTES.reposiciones}
                className="inline-flex min-h-9 items-center gap-1.5 self-start text-sm font-bold text-[var(--attention-ink)] underline decoration-current underline-offset-4 hover:opacity-80"
              >
                Ir a reposiciones
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </Link>
            </div>
          ) : (
            <p className="text-sm">No hay ventas en riesgo por ahora.</p>
          )}
        </div>
        <dl className="divide-y divide-[var(--border-subtle)] px-5">
          {details.map((detail) => (
            <div key={detail.label} className="flex items-center justify-between gap-3 py-3">
              <dt className="flex flex-col">
                <span className="font-bold">{detail.label}</span>
                <span className="text-sm text-[var(--ink-muted)]">{detail.sub}</span>
              </dt>
              <dd className="font-figure text-3xl">{detail.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
        <h2 id="impacto-historico" className="text-lg font-bold">Cómo ha cambiado</h2>
        {metricsHistory.length < 2 ? (
          <div className="flex min-h-32 flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-[var(--border-strong)] p-4 text-center">
            <p className="font-bold">
              {metricsHistory.length === 0 ? "Todavía no hay registros" : "Hay un solo registro por ahora"}
            </p>
            <p className="max-w-md text-[var(--ink-secondary)]">
              El gráfico aparece cuando haya al menos dos. Se agregan a medida que cambia el stock.
            </p>
          </div>
        ) : (
          <ImpactChart history={metricsHistory} formatValue={formatClp} />
        )}
      </section>

      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)]">
        <h2 id="riesgo-por-producto" className="border-b border-[var(--border-subtle)] px-4 py-3 text-lg font-bold">
          Productos con más plata en riesgo
        </h2>
        {topRiskTasks.length === 0 ? (
          <p className="px-4 py-6 text-[var(--ink-secondary)]">
            No hay productos en riesgo. Aparecerán cuando una góndola empiece a vaciarse.
          </p>
        ) : (
          <ol className="divide-y divide-[var(--border-subtle)]">
            {topRiskTasks.map((task) => (
              <li key={task.sku_id} className="flex flex-col gap-1 px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-base font-bold">{task.product_name}</h3>
                  <p className="font-figure text-2xl">{formatClp(task.total_cbar_clp)}</p>
                </div>
                <p className="text-sm text-[var(--ink-secondary)]">
                  Probabilidad de quiebre {Math.round(task.stockout_probability * 100)}%. Pérdida directa{" "}
                  {formatClp(task.direct_loss_clp)}, compras asociadas {formatClp(task.cascade_loss_clp)}.
                </p>
                <p className="text-sm text-[var(--ink-muted)]">
                  Se compra junto con: {companionNames(task.affected_companion_skus)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
