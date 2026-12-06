import { useState, type PointerEvent, type ReactElement } from "react";
import type { MetricsHistoryPoint } from "../../services/api_client";

type ImpactChartProps = {
  history: MetricsHistoryPoint[];
  formatValue: (value: number) => string;
};

type Series = {
  key: "goodstock_rescued_revenue_clp" | "erp_lost_revenue_clp" | "total_cbar_clp";
  label: string;
  color: string;
  dash: string | undefined;
};

const SERIES: Series[] = [
  { key: "goodstock_rescued_revenue_clp", label: "Ventas rescatadas", color: "var(--series-rescued)", dash: undefined },
  { key: "erp_lost_revenue_clp", label: "Pérdidas sin registro", color: "var(--series-lost)", dash: "7 4" },
  { key: "total_cbar_clp", label: "Ventas en riesgo", color: "var(--series-risk)", dash: "2 4" },
];

const WIDTH = 1000;
const HEIGHT = 200;

const timeFormatter = new Intl.DateTimeFormat("es-CL", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  second: "2-digit",
});

export function ImpactChart({ history, formatValue }: ImpactChartProps): ReactElement {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const lastIndex = history.length - 1;
  const activeIndex = hoverIndex === null ? lastIndex : Math.min(hoverIndex, lastIndex);
  const active = history[activeIndex];
  const first = history[0];
  const last = history[lastIndex];
  const maxValue = Math.max(1, ...history.flatMap((point) => SERIES.map((series) => point[series.key])));
  const x = (index: number): number => (index / lastIndex) * WIDTH;
  const y = (value: number): number => HEIGHT - (value / maxValue) * HEIGHT;

  const handlePointer = (event: PointerEvent<SVGSVGElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    setHoverIndex(Math.round(ratio * lastIndex));
  };

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid gap-2 sm:grid-cols-3">
        {SERIES.map((series) => (
          <li key={series.key} className="flex flex-col">
            <span className="flex items-center gap-2 text-sm text-[var(--ink-secondary)]">
              <svg aria-hidden="true" width="24" height="4" className="shrink-0">
                <line x1="0" y1="2" x2="24" y2="2" stroke={series.color} strokeWidth="3" strokeDasharray={series.dash} />
              </svg>
              {series.label}
            </span>
            <span className="text-lg font-bold tabular-nums">
              {active !== undefined ? formatValue(active[series.key]) : null}
            </span>
          </li>
        ))}
      </ul>

      <p className="text-sm text-[var(--ink-muted)]">
        {active !== undefined ? `Valores a las ${timeFormatter.format(new Date(active.ts_ms))}. ` : null}
        Máximo del gráfico: {formatValue(maxValue)}
      </p>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Evolución de ventas rescatadas, pérdidas sin registro y ventas en riesgo"
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setHoverIndex(null)}
        className="h-52 w-full touch-pan-y overflow-visible"
      >
        {[0, 0.5, 1].map((step) => (
          <line
            key={step}
            x1="0"
            x2={WIDTH}
            y1={HEIGHT * step}
            y2={HEIGHT * step}
            stroke="var(--border-subtle)"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <line
          x1={x(activeIndex)}
          x2={x(activeIndex)}
          y1="0"
          y2={HEIGHT}
          stroke="var(--border-strong)"
          vectorEffect="non-scaling-stroke"
        />
        {SERIES.map((series) => (
          <polyline
            key={series.key}
            points={history.map((point, index) => `${x(index)},${y(point[series.key])}`).join(" ")}
            fill="none"
            stroke={series.color}
            strokeWidth="2.5"
            strokeDasharray={series.dash}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>

      <div className="flex justify-between text-sm tabular-nums text-[var(--ink-muted)]">
        <span>{first !== undefined ? timeFormatter.format(new Date(first.ts_ms)) : null}</span>
        <span>{last !== undefined ? timeFormatter.format(new Date(last.ts_ms)) : null}</span>
      </div>

      <details>
        <summary className="flex min-h-11 cursor-pointer items-center font-bold text-[var(--action-text)]">
          Ver los datos en tabla
        </summary>
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr>
                <th scope="col" className="py-1 text-left">Hora</th>
                {SERIES.map((series) => (
                  <th key={series.key} scope="col" className="py-1 pl-2">{series.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {history.map((point) => (
                <tr key={`${point.seq}-${point.ts_ms}`}>
                  <th scope="row" className="py-1 text-left font-normal">
                    {timeFormatter.format(new Date(point.ts_ms))}
                  </th>
                  {SERIES.map((series) => (
                    <td key={series.key} className="py-1 pl-2">{formatValue(point[series.key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
