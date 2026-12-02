import type { ReactElement } from "react";
import { Activity, AlertTriangle, CheckCircle2, ShieldCheck, TrendingUp } from "lucide-react";
import { useGoodStockStore } from "../../lib/ws_store";

const clpFormatter = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

function formatClp(value: number): string {
  return clpFormatter.format(value);
}

function formatLatency(value: number): string {
  return `${value.toFixed(1)} ms`;
}

export function AbMetricsBar(): ReactElement {
  const metrics = useGoodStockStore((state) => state.metrics);

  if (metrics === null) {
    return (
      <section
        aria-label="Comparativa en vivo ERP tradicional frente a GoodStock IA"
        className="grid gap-3 rounded-xl border p-4"
        style={{
          backgroundColor: "var(--surface-panel)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--ink-primary)" }}>
            Comparativa operativa en vivo
          </h2>
          <span
            className="font-mono text-xs"
            style={{ color: "var(--ink-muted)" }}
          >
            Esperando telemetría del motor...
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {["ERP tradicional", "GoodStock IA", "Salud del motor"].map((label) => (
            <div
              key={label}
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: "var(--surface-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <p className="text-xs font-medium" style={{ color: "var(--ink-secondary)" }}>
                {label}
              </p>
              <div
                className="mt-2 h-6 w-28 rounded"
                style={{ backgroundColor: "var(--surface-sunken)" }}
              />
              <div
                className="mt-2 h-4 w-40 rounded"
                style={{ backgroundColor: "var(--surface-sunken)" }}
              />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Comparativa en vivo ERP tradicional frente a GoodStock IA"
      className="grid gap-3 rounded-xl border p-4"
      style={{
        backgroundColor: "var(--surface-panel)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold" style={{ color: "var(--ink-primary)" }}>
            Comparativa A/B en vivo
          </h2>
          <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Impacto acumulado del escenario activo
          </span>
        </div>
        <div
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
          style={{
            backgroundColor: "var(--surface-elevated)",
            borderColor: "var(--border-subtle)",
            color: "var(--ink-secondary)",
          }}
        >
          <Activity className="size-3.5" aria-hidden="true" style={{ color: "var(--signal-cyan)" }} />
          <span>Latencia del motor</span>
          <span className="font-mono font-semibold" style={{ color: "var(--ink-primary)" }}>
            {formatLatency(metrics.engine_latency_ms)}
          </span>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-12">
        <article
          className="rounded-lg border p-3.5 lg:col-span-4"
          style={{
            backgroundColor: "var(--surface-elevated)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold" style={{ color: "var(--ink-primary)" }}>
              ERP tradicional
            </h3>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: "color-mix(in srgb, var(--signal-critical) 14%, transparent)",
                color: "var(--signal-critical)",
              }}
            >
              <AlertTriangle className="size-3.5" aria-hidden="true" />
              Sin visibilidad de góndola
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs" style={{ color: "var(--ink-secondary)" }}>
                Quiebres ciegos
              </dt>
              <dd
                className="mt-0.5 font-mono text-2xl font-semibold"
                style={{ color: "var(--signal-critical)" }}
              >
                {metrics.erp_blind_stockouts}
              </dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: "var(--ink-secondary)" }}>
                Pérdida estimada
              </dt>
              <dd
                className="mt-0.5 font-mono text-2xl font-semibold"
                style={{ color: "var(--signal-critical)" }}
              >
                {formatClp(metrics.erp_lost_revenue_clp)}
              </dd>
            </div>
          </dl>
        </article>

        <article
          className="rounded-lg border p-3.5 lg:col-span-5"
          style={{
            backgroundColor: "var(--surface-elevated)",
            borderColor: "color-mix(in srgb, var(--signal-emerald) 45%, var(--border-subtle))",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold" style={{ color: "var(--ink-primary)" }}>
              GoodStock IA
            </h3>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: "color-mix(in srgb, var(--signal-emerald) 14%, transparent)",
                color: "var(--signal-emerald)",
              }}
            >
              <TrendingUp className="size-3.5" aria-hidden="true" />
              Rescate causal activo
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs" style={{ color: "var(--ink-secondary)" }}>
                Ventas rescatadas
              </dt>
              <dd
                className="mt-0.5 font-mono text-2xl font-semibold"
                style={{ color: "var(--signal-emerald)" }}
              >
                {metrics.goodstock_rescued_sales}
              </dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: "var(--ink-secondary)" }}>
                Ingresos rescatados
              </dt>
              <dd
                className="mt-0.5 font-mono text-2xl font-semibold"
                style={{ color: "var(--signal-emerald)" }}
              >
                {formatClp(metrics.goodstock_rescued_revenue_clp)}
              </dd>
            </div>
          </dl>
        </article>

        <article
          className="rounded-lg border p-3.5 lg:col-span-3"
          style={{
            backgroundColor: "var(--surface-elevated)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <h3 className="text-sm font-semibold" style={{ color: "var(--ink-primary)" }}>
            Protección operativa
          </h3>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <dt
                className="flex items-center gap-1 text-xs"
                style={{ color: "var(--ink-secondary)" }}
              >
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" style={{ color: "var(--accent-cobalt)" }} />
                Sobreventas evitadas
              </dt>
              <dd
                className="mt-0.5 font-mono text-xl font-semibold"
                style={{ color: "var(--ink-primary)" }}
              >
                {metrics.prevented_online_oversells}
              </dd>
            </div>
            <div>
              <dt
                className="flex items-center gap-1 text-xs"
                style={{ color: "var(--ink-secondary)" }}
              >
                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" style={{ color: "var(--signal-emerald)" }} />
                Reposiciones
              </dt>
              <dd
                className="mt-0.5 font-mono text-xl font-semibold"
                style={{ color: "var(--ink-primary)" }}
              >
                {metrics.completed_restocks}
              </dd>
            </div>
          </dl>
        </article>
      </div>
    </section>
  );
}
