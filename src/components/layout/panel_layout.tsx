"use client";

import { useEffect, useMemo, type ReactElement, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldAlert,
  ShoppingBag,
  UserCircle2,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOperationsSession } from "../../hooks/use_operations_session";
import { useGoodStockStore } from "../../lib/ws_store";
import { APP_ROUTES } from "../../routes_config";
import { useOpsUiStore } from "../../stores/ops_ui_store";

type NavItem = {
  to: string;
  label: string;
  icon: ReactElement;
  badge?: number;
  badgeTone?: "amber" | "neutral";
};

type PanelLayoutProps = {
  children: ReactNode;
};

export function PanelLayout({ children }: PanelLayoutProps): ReactElement {
  useOperationsSession();
  const pathname = usePathname();
  const sidebarCollapsed = useOpsUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useOpsUiStore((state) => state.toggleSidebar);
  const hydratePreferences = useOpsUiStore((state) => state.hydratePreferences);

  useEffect(() => {
    hydratePreferences();
  }, [hydratePreferences]);

  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);
  const tasks = useGoodStockStore((state) => state.tasks);
  const alerts = useGoodStockStore((state) => state.alerts);
  const products = useGoodStockStore((state) => state.products);
  const operatorSession = useGoodStockStore((state) => state.operatorSession);
  const errorBanner = useGoodStockStore((state) => state.errorBanner);
  const clearError = useGoodStockStore((state) => state.clearError);

  const pendingRestockCount = useMemo(
    () => tasks.filter((task) => task.units_to_restock > 0).length,
    [tasks],
  );
  const pendingAlertCount = useMemo(
    () => alerts.filter((alert) => alert.status === "PENDING_REVIEW").length,
    [alerts],
  );

  const primaryNav: NavItem[] = [
    {
      to: APP_ROUTES.reposiciones,
      label: "Reposiciones",
      icon: <PackageCheck className="size-4 shrink-0" />,
      badge: pendingRestockCount,
      badgeTone: "neutral",
    },
    {
      to: APP_ROUTES.alertas,
      label: "Alertas",
      icon: <ShieldAlert className="size-4 shrink-0" />,
      badge: pendingAlertCount,
      badgeTone: pendingAlertCount > 0 ? "amber" : "neutral",
    },
    {
      to: APP_ROUTES.inventario,
      label: "Inventario",
      icon: <Boxes className="size-4 shrink-0" />,
      badge: products.length,
      badgeTone: "neutral",
    },
    {
      to: APP_ROUTES.estadisticas,
      label: "Estadísticas",
      icon: <BarChart3 className="size-4 shrink-0" />,
    },
  ];

  const scenarioLabel = scenarioId === "sim_lider" ? "Sala principal" : "Cámara en vivo";
  const statusDotClass =
    connectionStatus === "live"
      ? "bg-[var(--brand-green)]"
      : connectionStatus === "reconnecting" || connectionStatus === "connecting"
        ? "bg-[var(--signal-amber)]"
        : "bg-[var(--signal-critical)]";

  return (
    <div
      style={{ minBlockSize: "100dvh", inlineSize: "100%" }}
      className="flex flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)] md:flex-row"
    >
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--surface-panel)] transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-dvh ${
          sidebarCollapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="flex flex-col gap-4 p-3">
          <div className="flex items-center justify-between gap-2">
            <Link
              href={APP_ROUTES.reposiciones}
              className="flex min-w-0 items-center gap-2.5 overflow-hidden"
            >
              <img
                src="/favicon.svg"
                alt="GoodStock"
                className="block size-8 shrink-0 rounded-lg shadow-sm"
              />
              {!sidebarCollapsed ? (
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <span className="font-display truncate text-base font-bold tracking-tight text-[var(--ink-primary)]">
                    GoodStock
                  </span>
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">
                    Panel
                  </span>
                </div>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </button>
          </div>

          <nav aria-label="Navegación del panel" className="flex flex-col gap-1">
            {primaryNav.map((item) => {
              const isActive = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-[var(--brand-green-border)]/45 bg-[var(--brand-green)]/12 text-[var(--ink-primary)]"
                      : "border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {item.icon}
                    {!sidebarCollapsed ? <span className="truncate">{item.label}</span> : null}
                  </span>
                  {!sidebarCollapsed && item.badge !== undefined ? (
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        item.badgeTone === "amber"
                          ? "border-[var(--signal-amber)]/40 bg-[var(--signal-amber)]/15 text-[var(--signal-amber)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-[var(--border-subtle)] p-3">
          {!sidebarCollapsed ? (
            <div className="mb-1 flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-2.5 py-1.5 text-[11px]">
              <span className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                <span className={`size-2 rounded-full ${statusDotClass}`} />
                {scenarioLabel}
              </span>
              <span className="text-[var(--ink-muted)]">
                {connectionStatus === "live"
                  ? "En vivo"
                  : connectionStatus === "offline"
                    ? "Sin conexión"
                    : "Conectando"}
              </span>
            </div>
          ) : (
            <div
              title={scenarioLabel}
              className="mx-auto mb-1 flex size-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
            >
              <span className={`size-2 rounded-full ${statusDotClass}`} />
            </div>
          )}

          <Link
            href={APP_ROUTES.configuracion}
            title={sidebarCollapsed ? "Configuración" : undefined}
            className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-sm font-medium transition-colors ${
              pathname === APP_ROUTES.configuracion
                ? "border-[var(--brand-green-border)]/45 bg-[var(--brand-green)]/12 text-[var(--ink-primary)]"
                : "border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Settings className="size-4 shrink-0" />
            {!sidebarCollapsed ? <span>Configuración</span> : null}
          </Link>

          <Link
            href={APP_ROUTES.tienda}
            aria-label="Tienda Virtual"
            title={sidebarCollapsed ? "Tienda Virtual" : undefined}
            className="flex min-h-11 items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
          >
            <ShoppingBag aria-hidden="true" className="size-4 shrink-0 text-[var(--brand-green-text)]" />
            {!sidebarCollapsed ? <span>Tienda Virtual</span> : null}
          </Link>

          <Link
            href={APP_ROUTES.sesion}
            title={sidebarCollapsed ? "Sesión" : undefined}
            className={`mt-1 flex items-center gap-2.5 rounded-lg border px-2.5 py-2 transition-colors ${
              pathname === APP_ROUTES.sesion
                ? "border-[var(--brand-green-border)]/45 bg-[var(--brand-green)]/12"
                : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] hover:border-[var(--border-strong)]"
            }`}
          >
            <UserCircle2 className="size-5 shrink-0 text-[var(--ink-primary)]" />
            {!sidebarCollapsed ? (
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                  {operatorSession?.operator_name ?? "Operador Turno"}
                </span>
                <span className="truncate text-[11px] text-[var(--ink-muted)]">
                  {operatorSession?.role === "RESTOCKER" ? "Reponedor" : "Supervisor"} ·{" "}
                  {operatorSession?.store_name ?? "Tienda"}
                </span>
              </div>
            ) : null}
          </Link>
        </div>
      </aside>

      <header className="flex flex-col gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2.5 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link href={APP_ROUTES.reposiciones} className="flex items-center gap-2">
            <img src="/favicon.svg" alt="GoodStock" className="block size-7 rounded-lg" />
            <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
              GoodStock Panel
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
            <span className={`size-2 rounded-full ${statusDotClass}`} />
            {scenarioLabel}
          </span>
        </div>
        <nav aria-label="Navegación móvil" className="flex gap-1 overflow-x-auto pb-0.5">
          {[
            ...primaryNav,
            {
              to: APP_ROUTES.configuracion,
              label: "Configuración",
              icon: <Settings className="size-3.5 shrink-0" />,
            },
            {
              to: APP_ROUTES.sesion,
              label: "Sesión",
              icon: <UserCircle2 className="size-3.5 shrink-0" />,
            },
          ].map((item) => {
            const isActive = pathname === item.to;
            return (
              <Link
                key={item.to}
                href={item.to}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  isActive
                    ? "border-[var(--brand-green-border)]/45 bg-[var(--brand-green)]/12 text-[var(--ink-primary)]"
                    : "border-[var(--border-subtle)] text-[var(--ink-secondary)]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex min-w-0 flex-1 flex-col gap-4 p-4">
        {errorBanner !== null ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--signal-critical)]/40 bg-[var(--signal-critical)]/10 px-3.5 py-2 text-xs text-[var(--signal-critical)]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              <span className="truncate font-medium">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              aria-label="Cerrar alerta de error"
              className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--signal-critical)]/15"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : null}

        {children}
      </main>
    </div>
  );
}
