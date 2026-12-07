"use client";

import { useEffect, useMemo, type ReactElement, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CircleHelp,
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
import { useOperatorAccess } from "../../hooks/use_operator_access";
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
      icon: <PackageCheck className="size-5 shrink-0" />,
      badge: pendingRestockCount,
      badgeTone: "neutral",
    },
    {
      to: APP_ROUTES.alertas,
      label: "Alertas",
      icon: <ShieldAlert className="size-5 shrink-0" />,
      badge: pendingAlertCount,
      badgeTone: pendingAlertCount > 0 ? "amber" : "neutral",
    },
    {
      to: APP_ROUTES.inventario,
      label: "Inventario",
      icon: <Boxes className="size-5 shrink-0" />,
    },
    {
      to: APP_ROUTES.estadisticas,
      label: "Estadísticas",
      icon: <BarChart3 className="size-5 shrink-0" />,
    },
  ];

  const scenarioLabel = scenarioId === "sim_lider" ? "Sala principal" : "Cámara en vivo";
  const connectionLabel =
    connectionStatus === "live"
      ? "En vivo"
      : connectionStatus === "offline"
        ? "Sin conexión"
        : "Conectando";
  const statusDotClass =
    connectionStatus === "live"
      ? "bg-[var(--state-ok)]"
      : connectionStatus === "offline"
        ? "bg-[var(--signal-critical)]"
        : "bg-[var(--attention)] ring-1 ring-[var(--signal-amber)]";

  const sideLinkClass = (isActive: boolean): string =>
    `flex min-h-11 items-center gap-3 rounded-md px-3 text-[0.9375rem] ${
      sidebarCollapsed ? "justify-center px-0" : ""
    } ${
      isActive
        ? "bg-[var(--action-soft)] font-bold text-[var(--action-text)]"
        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
    }`;

  const roleAccess = useOperatorAccess();
  const roleLabel =
    roleAccess.role === "RESTOCKER" ? "Reponedor" : "Supervisor";
  const roleBadgeText = roleAccess.isPaused ? "En pausa" : roleLabel;
  const headerIconClass = (isActive: boolean): string =>
    `inline-flex size-11 items-center justify-center rounded-md ${
      isActive ? "bg-[var(--action-soft)] text-[var(--action-text)]" : "text-[var(--ink-secondary)]"
    }`;

  return (
    <div
      style={{ minBlockSize: "100dvh", inlineSize: "100%" }}
      className="flex flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)] md:flex-row"
    >
      <aside
        className={`hidden shrink-0 flex-col justify-between overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--surface-panel)] transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-dvh ${
          sidebarCollapsed ? "w-[4.5rem]" : "w-60"
        }`}
      >
        <div className="flex flex-col gap-5 p-3">
          <div
            className={`flex items-center justify-between gap-2 ${sidebarCollapsed ? "flex-col" : ""}`}
          >
            <Link
              href={APP_ROUTES.reposiciones}
              className="flex min-h-11 min-w-0 items-center gap-2.5"
            >
              <img src="/favicon.svg" alt="" className="block size-8 shrink-0 rounded-md" />
              <span
                className={
                  sidebarCollapsed
                    ? "sr-only"
                    : "font-display truncate text-lg font-bold text-[var(--ink-primary)]"
                }
              >
                GoodStock
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-5" />
              ) : (
                <PanelLeftClose className="size-5" />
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
                  aria-current={isActive ? "page" : undefined}
                  className={sideLinkClass(isActive)}
                >
                  {item.icon}
                  <span className={sidebarCollapsed ? "sr-only" : "min-w-0 flex-1 truncate"}>
                    {item.label}
                  </span>
                  {!sidebarCollapsed && item.badge !== undefined && item.badge > 0 ? (
                    <span
                      className={`min-w-6 rounded px-1.5 text-center text-sm font-bold tabular-nums ${
                        item.badgeTone === "amber"
                          ? "bg-[var(--attention)] text-[var(--attention-ink)]"
                          : "bg-[var(--surface-sunken)] text-[var(--ink-secondary)]"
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

        <div className="flex flex-col gap-1 border-t border-[var(--border-subtle)] p-3">
          <div
            className={`mb-1 flex items-center gap-2 py-1.5 text-sm ${
              sidebarCollapsed ? "flex-col justify-center px-0" : "justify-between pr-1 pl-3"
            }`}
          >
            <div
              title={`${scenarioLabel}: ${connectionLabel}`}
              className="flex min-w-0 items-center gap-2.5"
            >
              <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${statusDotClass}`} />
              <span className={sidebarCollapsed ? "sr-only" : "flex min-w-0 flex-col leading-tight"}>
                <span className="truncate font-bold">{connectionLabel}</span>
                <span className="truncate text-[var(--ink-muted)]">{scenarioLabel}</span>
              </span>
            </div>
            <Link
              href={`${APP_ROUTES.reposiciones}?paso=1`}
              aria-label="Ver recorrido"
              title="Ver recorrido"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
            >
              <CircleHelp aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <Link
            href={APP_ROUTES.configuracion}
            title={sidebarCollapsed ? "Configuración" : undefined}
            className={sideLinkClass(pathname === APP_ROUTES.configuracion)}
          >
            <Settings className="size-5 shrink-0" />
            <span className={sidebarCollapsed ? "sr-only" : ""}>Configuración</span>
          </Link>

          <Link
            href={APP_ROUTES.tienda}
            title={sidebarCollapsed ? "Tienda virtual" : undefined}
            className={sideLinkClass(false)}
          >
            <ShoppingBag aria-hidden="true" className="size-5 shrink-0" />
            <span className={sidebarCollapsed ? "sr-only" : ""}>Tienda virtual</span>
          </Link>

          <Link
            href={APP_ROUTES.sesion}
            title={sidebarCollapsed ? "Sesión" : undefined}
            className={sideLinkClass(pathname === APP_ROUTES.sesion)}
          >
            <UserCircle2 className="size-5 shrink-0" />
            <span className={sidebarCollapsed ? "sr-only" : "flex min-w-0 flex-col leading-tight"}>
              <span className="truncate font-bold text-[var(--ink-primary)]">
                {operatorSession?.operator_name ?? "Operador de turno"}
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                <span
                  className={`inline-flex shrink-0 rounded px-1.5 py-0.5 text-[0.6875rem] font-bold ${
                    roleAccess.isPaused
                      ? "bg-[var(--attention-soft)] text-[var(--attention-soft-ink)]"
                      : roleAccess.isRestocker
                        ? "bg-[var(--surface-sunken)] text-[var(--ink-secondary)]"
                        : "bg-[var(--action-soft)] text-[var(--action-text)]"
                  }`}
                >
                  {roleBadgeText}
                </span>
                <span className="truncate font-normal">
                  {operatorSession?.store_name ?? "tienda"}
                </span>
              </span>
            </span>
          </Link>
        </div>
      </aside>

      <header className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-panel)] py-1.5 pr-2 pl-4 md:hidden">
        <Link href={APP_ROUTES.reposiciones} className="flex min-h-11 min-w-0 items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="block size-8 shrink-0 rounded-md" />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="font-display text-base font-bold">GoodStock</span>
            <span className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
              <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${statusDotClass}`} />
              <span className="truncate">
                {connectionLabel}, {scenarioLabel.toLowerCase()}
              </span>
            </span>
          </span>
        </Link>
        <div className="flex shrink-0 gap-1">
          <Link
            href={`${APP_ROUTES.reposiciones}?paso=1`}
            aria-label="Ver recorrido"
            className={headerIconClass(false)}
          >
            <CircleHelp className="size-5" />
          </Link>
          <Link
            href={APP_ROUTES.configuracion}
            aria-label="Configuración"
            className={headerIconClass(pathname === APP_ROUTES.configuracion)}
          >
            <Settings className="size-5" />
          </Link>
          <Link
            href={APP_ROUTES.sesion}
            aria-label="Sesión"
            className={headerIconClass(pathname === APP_ROUTES.sesion)}
          >
            <UserCircle2 className="size-5" />
          </Link>
        </div>
      </header>

      <main className="flex min-w-0 flex-1 flex-col gap-4 p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:p-6">
        {roleAccess.isPaused ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--attention)] bg-[var(--attention-soft)] px-3 py-2 text-sm text-[var(--attention-soft-ink)]"
          >
            <span className="font-semibold">
              Tu turno está en pausa (solo lectura). Reanuda el turno para operar en sala.
            </span>
            {pathname !== APP_ROUTES.sesion ? (
              <Link
                href={APP_ROUTES.sesion}
                className="font-bold underline underline-offset-4 hover:opacity-80"
              >
                Ir a Sesión
              </Link>
            ) : null}
          </div>
        ) : null}

        {errorBanner !== null ? (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-md border-2 border-[var(--signal-critical)] bg-[var(--surface-panel)] py-1 pr-1 pl-3 text-[var(--signal-critical)]"
          >
            <div className="flex min-w-0 items-start gap-2 py-2.5">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" />
              <span className="font-bold break-words">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              aria-label="Cerrar aviso de error"
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-[var(--surface-elevated)]"
            >
              <X className="size-5" />
            </button>
          </div>
        ) : null}

        {children}
      </main>

      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border-subtle)] bg-[var(--surface-panel)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {primaryNav.map((item) => {
          const isActive = pathname === item.to;
          return (
            <Link
              key={item.to}
              href={item.to}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-1 border-t-4 text-xs ${
                isActive
                  ? "border-[var(--action-text)] font-bold text-[var(--action-text)]"
                  : "border-transparent text-[var(--ink-secondary)]"
              }`}
            >
              <span className="relative">
                {item.icon}
                {item.badge !== undefined && item.badge > 0 ? (
                  <span
                    className={`absolute -top-2 left-3.5 min-w-5 rounded px-1 text-center text-xs font-bold tabular-nums ${
                      item.badgeTone === "amber"
                        ? "bg-[var(--attention)] text-[var(--attention-ink)]"
                        : "bg-[var(--ink-primary)] text-[var(--surface-panel)]"
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
