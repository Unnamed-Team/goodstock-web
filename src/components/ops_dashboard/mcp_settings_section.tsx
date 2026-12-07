"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
} from "react";
import {
  Bot,
  Check,
  Copy,
  KeyRound,
  Lock,
  Pause,
  Play,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { ConfirmDialog } from "../ui/confirm_dialog";
import { useNativeDialog } from "../../hooks/use_native_dialog";
import { APP_ROUTES } from "../../routes_config";
import type {
  McpAccessLevel,
  McpConfigResponse,
  McpPermissions,
  McpReadOnlyLevel,
  UpdateMcpConfigRequest,
} from "../../services/api_client";

type McpSettingsSectionProps = {
  mcpConfig: McpConfigResponse | null;
  freshToken: string | null;
  canManage: boolean;
  isPaused: boolean;
  pendingAction: string | null;
  onSaveConfig: (request: UpdateMcpConfigRequest) => Promise<void>;
  onRotateToken: () => Promise<void>;
  onRevokeToken: () => Promise<void>;
  onClearFreshToken: () => void;
};

type SnippetTab = "json" | "url" | "cli";

type NormalizedPermissions = {
  catalog: McpAccessLevel;
  allow_catalog_delete: boolean;
  inventory: McpAccessLevel;
  restock: McpAccessLevel;
  alerts: McpAccessLevel;
  metrics: McpReadOnlyLevel;
  store_layout: McpReadOnlyLevel;
  settings: McpAccessLevel;
};

type ToggleSlot = {
  id: string;
  label: string;
  pressed: boolean;
  disabled: boolean;
  onClick?: () => void;
};

const DEFAULT_PUBLIC_ORIGIN = "https://goodstock.up.railway.app";

function subscribeNoop(): () => void {
  return () => undefined;
}

function getClientOrigin(): string {
  return window.location.origin;
}

function getServerOrigin(): string {
  return DEFAULT_PUBLIC_ORIGIN;
}

function normalizePermissions(raw: McpPermissions | undefined): NormalizedPermissions {
  return {
    catalog: raw?.catalog ?? "read_write",
    allow_catalog_delete: raw?.allow_catalog_delete ?? false,
    inventory: raw?.inventory ?? "read",
    restock: raw?.restock ?? "read",
    alerts: raw?.alerts ?? "read",
    metrics: raw?.metrics ?? "read",
    store_layout: raw?.store_layout ?? "read",
    settings: raw?.settings ?? "off",
  };
}

function formatDateTime(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) {
    return "Sin actividad";
  }
  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(ms));
}

function CopyTextButton({
  value,
  label,
}: {
  value: string;
  label: string;
}): ReactElement {
  const [copied, setCopied] = useState(false);

  const handleCopy = (): void => {
    if (typeof navigator === "undefined" || navigator.clipboard === undefined) {
      return;
    }
    void navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="btn btn-secondary min-h-9 px-3 text-sm"
    >
      {copied ? (
        <>
          <Check aria-hidden="true" className="size-4 text-[var(--state-ok)]" />
          <span>Copiado</span>
        </>
      ) : (
        <>
          <Copy aria-hidden="true" className="size-4" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

function HoverRevealToken({ token }: { token: string | null }): ReactElement {
  const displayValue = token ?? "Regenera el token para verlo completo aquí";
  return (
    <span
      tabIndex={0}
      aria-label="Token MCP oculto. Pasa el cursor para verlo completo."
      className="group/token relative inline-flex h-5 w-[70px] cursor-pointer items-center justify-center rounded border border-[var(--border-strong)] bg-[var(--ink-secondary)] align-middle font-mono text-xs transition-colors hover:h-auto hover:w-auto hover:max-w-full hover:border-[var(--action)] hover:bg-[var(--action-soft)] hover:px-2 hover:py-0.5 focus-visible:h-auto focus-visible:w-auto focus-visible:max-w-full focus-visible:border-[var(--action)] focus-visible:bg-[var(--action-soft)] focus-visible:px-2 focus-visible:py-0.5"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none select-none text-transparent group-hover/token:hidden group-focus-visible/token:hidden"
      >
        ••••••••
      </span>
      <span className="hidden font-bold whitespace-pre-wrap break-all text-[var(--ink-primary)] select-all group-hover/token:inline group-focus-visible/token:inline">
        {displayValue}
      </span>
    </span>
  );
}

export function McpSettingsSection({
  mcpConfig,
  freshToken,
  canManage,
  isPaused,
  pendingAction,
  onSaveConfig,
  onRotateToken,
}: McpSettingsSectionProps): ReactElement {
  const [snippetTab, setSnippetTab] = useState<SnippetTab>("json");
  const autoProvisionedWsRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      canManage &&
      mcpConfig !== null &&
      !mcpConfig.has_token &&
      pendingAction === null &&
      autoProvisionedWsRef.current !== mcpConfig.workspace_id
    ) {
      autoProvisionedWsRef.current = mcpConfig.workspace_id;
      void onRotateToken();
    }
  }, [canManage, mcpConfig, onRotateToken, pendingAction]);

  const handleConfirmRotate = useCallback(
    (outcome: string): void => {
      if (outcome === "confirm") {
        void onRotateToken();
      }
    },
    [onRotateToken],
  );

  const rotateDialog = useNativeDialog(handleConfirmRotate);

  const isBusy = pendingAction !== null;
  const controlsDisabled = isBusy || !canManage || mcpConfig === null;
  const permissions = useMemo(
    () => normalizePermissions(mcpConfig?.permissions),
    [mcpConfig?.permissions],
  );

  const origin = useSyncExternalStore(
    subscribeNoop,
    getClientOrigin,
    getServerOrigin,
  );
  const mcpBaseUrl = `${origin}/mcp`;

  const resolvedToken = freshToken;
  const copyTokenValue = resolvedToken ?? "";

  const copyableSnippet = useMemo(() => {
    const tokenString = resolvedToken ?? "";
    if (snippetTab === "url") {
      return `${mcpBaseUrl}?token=${encodeURIComponent(tokenString)}`;
    }
    if (snippetTab === "cli") {
      return `claude mcp add --transport http goodstock ${mcpBaseUrl} --header "Authorization: Bearer ${tokenString}"`;
    }
    return JSON.stringify(
      {
        mcpServers: {
          goodstock: {
            url: mcpBaseUrl,
            headers: {
              Authorization: `Bearer ${tokenString}`,
            },
          },
        },
      },
      null,
      2,
    );
  }, [mcpBaseUrl, resolvedToken, snippetTab]);

  const updatePermissions = useCallback(
    (patch: Partial<NormalizedPermissions>): void => {
      if (mcpConfig === null || !canManage || isBusy) {
        return;
      }
      void onSaveConfig({
        enabled: mcpConfig.enabled,
        permissions: {
          ...permissions,
          ...patch,
        },
      });
    },
    [canManage, isBusy, mcpConfig, onSaveConfig, permissions],
  );

  const handleToggleEnabled = (): void => {
    if (mcpConfig === null || !canManage || isBusy) {
      return;
    }
    void onSaveConfig({
      enabled: !mcpConfig.enabled,
      permissions,
    });
  };

  const handleOpenRotateConfirm = (): void => {
    if (controlsDisabled) {
      return;
    }
    rotateDialog.openDialog();
  };

  const permissionRows: readonly {
    key: string;
    title: string;
    desc: string;
    slots: readonly ToggleSlot[];
  }[] = [
    {
      key: "catalog",
      title: "Catálogo de productos",
      desc: "Consultar precios, marcas y pasillos; en escritura también crear o editar productos.",
      slots: [
        {
          id: "off",
          label: "Desactivado",
          pressed: permissions.catalog === "off",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ catalog: "off" }),
        },
        {
          id: "read",
          label: "Solo lectura",
          pressed: permissions.catalog === "read",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ catalog: "read" }),
        },
        {
          id: "read_write",
          label: "Lectura y escritura",
          pressed: permissions.catalog === "read_write",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ catalog: "read_write" }),
        },
      ],
    },
    {
      key: "catalog_delete",
      title: "Eliminación de productos",
      desc: "Permitir que el asistente elimine productos existentes del catálogo.",
      slots: [
        {
          id: "off",
          label: "Desactivado",
          pressed: !permissions.allow_catalog_delete,
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ allow_catalog_delete: false }),
        },
        {
          id: "delete",
          label: "Permitido",
          pressed: permissions.allow_catalog_delete,
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ allow_catalog_delete: true }),
        },
        {
          id: "na",
          label: "No aplica",
          pressed: false,
          disabled: true,
        },
      ],
    },
    {
      key: "inventory",
      title: "Stock e inventario",
      desc: "Ver cuánto queda en sala, bodega, carros y tienda online; en escritura permite corregir cantidades.",
      slots: [
        {
          id: "off",
          label: "Desactivado",
          pressed: permissions.inventory === "off",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ inventory: "off" }),
        },
        {
          id: "read",
          label: "Solo lectura",
          pressed: permissions.inventory === "read",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ inventory: "read" }),
        },
        {
          id: "read_write",
          label: "Lectura y escritura",
          pressed: permissions.inventory === "read_write",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ inventory: "read_write" }),
        },
      ],
    },
    {
      key: "restock",
      title: "Reposiciones",
      desc: "Ver qué falta por reponer y cuánto dinero está en riesgo; en escritura permite enviar o cancelar reposiciones.",
      slots: [
        {
          id: "off",
          label: "Desactivado",
          pressed: permissions.restock === "off",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ restock: "off" }),
        },
        {
          id: "read",
          label: "Solo lectura",
          pressed: permissions.restock === "read",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ restock: "read" }),
        },
        {
          id: "read_write",
          label: "Lectura y escritura",
          pressed: permissions.restock === "read_write",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ restock: "read_write" }),
        },
      ],
    },
    {
      key: "alerts",
      title: "Alertas de diferencias",
      desc: "Ver diferencias de stock y productos fuera de lugar; en escritura permite resolverlas.",
      slots: [
        {
          id: "off",
          label: "Desactivado",
          pressed: permissions.alerts === "off",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ alerts: "off" }),
        },
        {
          id: "read",
          label: "Solo lectura",
          pressed: permissions.alerts === "read",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ alerts: "read" }),
        },
        {
          id: "read_write",
          label: "Lectura y escritura",
          pressed: permissions.alerts === "read_write",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ alerts: "read_write" }),
        },
      ],
    },
    {
      key: "metrics",
      title: "Métricas y estadísticas",
      desc: "Ver ventas recuperadas, pérdidas evitadas y su evolución.",
      slots: [
        {
          id: "off",
          label: "Desactivado",
          pressed: permissions.metrics === "off",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ metrics: "off" }),
        },
        {
          id: "read",
          label: "Solo lectura",
          pressed: permissions.metrics === "read",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ metrics: "read" }),
        },
        {
          id: "na",
          label: "No aplica",
          pressed: false,
          disabled: true,
        },
      ],
    },
    {
      key: "store_layout",
      title: "Mapa de tienda y pasillos",
      desc: "Ver pasillos, góndolas, cámaras y dónde está cada producto.",
      slots: [
        {
          id: "off",
          label: "Desactivado",
          pressed: permissions.store_layout === "off",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ store_layout: "off" }),
        },
        {
          id: "read",
          label: "Solo lectura",
          pressed: permissions.store_layout === "read",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ store_layout: "read" }),
        },
        {
          id: "na",
          label: "No aplica",
          pressed: false,
          disabled: true,
        },
      ],
    },
    {
      key: "settings",
      title: "Ajustes de tienda",
      desc: "Ver o cambiar el tiempo de espera antes de alertar y la sensibilidad de las cámaras.",
      slots: [
        {
          id: "off",
          label: "Desactivado",
          pressed: permissions.settings === "off",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ settings: "off" }),
        },
        {
          id: "read",
          label: "Solo lectura",
          pressed: permissions.settings === "read",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ settings: "read" }),
        },
        {
          id: "read_write",
          label: "Lectura y escritura",
          pressed: permissions.settings === "read_write",
          disabled: controlsDisabled,
          onClick: () => updatePermissions({ settings: "read_write" }),
        },
      ],
    },
  ];

  return (
    <section
      id="mcp-server-section"
      className="flex flex-col gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Bot aria-hidden="true" className="size-5 text-[var(--action-text)]" />
          <h2 className="text-lg font-bold">Servidor MCP para Agentes IA</h2>
          {mcpConfig !== null ? (
            <span
              role="status"
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                mcpConfig.enabled
                  ? "bg-[var(--action-soft)] text-[var(--state-ok)]"
                  : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
              }`}
            >
              {mcpConfig.enabled ? "Activo" : "En pausa"}
            </span>
          ) : null}
        </div>
      </div>

      {!canManage ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--ink-secondary)]">
          <span className="flex items-center gap-2">
            <Lock aria-hidden="true" className="size-4 shrink-0 text-[var(--ink-muted)]" />
            <span>
              {isPaused
                ? "Turno en pausa. Reanuda el turno en Sesión para administrar el servidor MCP."
                : "La administración del servidor MCP y su token es exclusiva de Supervisor activo."}
            </span>
          </span>
          <Link
            href={APP_ROUTES.sesion}
            className="font-bold text-[var(--action-text)] underline underline-offset-4"
          >
            Ir a Sesión
          </Link>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <KeyRound aria-hidden="true" className="size-4 text-[var(--ink-secondary)]" />
              <span className="font-bold">Token de acceso MCP</span>
            </div>
            <p className="text-sm text-[var(--ink-secondary)]">
              {mcpConfig?.has_token ? (
                <>
                  Token activo{" "}
                  <code className="rounded bg-[var(--surface-panel)] px-1.5 py-0.5 font-mono text-xs font-bold">
                    {mcpConfig.token_prefix}
                  </code>
                  {" · "}
                  <span className="tabular-nums">{mcpConfig.total_calls}</span> llamadas
                  {" · "}
                  Último uso: {formatDateTime(mcpConfig.last_used_at_ms)}
                </>
              ) : (
                "Preparando token MCP..."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={controlsDisabled}
              onClick={handleOpenRotateConfirm}
              className="btn btn-primary"
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              <span>Regenerar token</span>
            </button>
            <button
              type="button"
              disabled={controlsDisabled}
              onClick={handleToggleEnabled}
              className="btn btn-secondary shrink-0"
            >
              {mcpConfig?.enabled ? (
                <>
                  <Pause aria-hidden="true" className="size-4" />
                  <span>Pausar MCP</span>
                </>
              ) : (
                <>
                  <Play aria-hidden="true" className="size-4" />
                  <span>Activar MCP</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              Cómo conectar tu asistente al MCP
            </span>
            <div role="group" aria-label="Formato de conexión MCP" className="segmented">
              {(
                [
                  { id: "json", label: "Archivo JSON" },
                  { id: "url", label: "Enlace directo" },
                  { id: "cli", label: "Terminal" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={snippetTab === tab.id}
                  onClick={() => setSnippetTab(tab.id)}
                  className="segment text-xs"
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 font-mono text-xs leading-relaxed text-[var(--ink-primary)]">
            {snippetTab === "json" ? (
              <pre className="m-0 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
                <code>
                  {"{\n  \"mcpServers\": {\n    \"goodstock\": {\n      \"url\": \""}
                  {mcpBaseUrl}
                  {"\",\n      \"headers\": {\n        \"Authorization\": \"Bearer "}
                  <HoverRevealToken token={resolvedToken} />
                  {"\"\n      }\n    }\n  }\n}"}
                </code>
              </pre>
            ) : snippetTab === "url" ? (
              <div className="flex flex-wrap items-center gap-1 break-all">
                <span>{mcpBaseUrl}?token=</span>
                <HoverRevealToken token={resolvedToken} />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1 break-words">
                <span>claude mcp add --transport http goodstock {mcpBaseUrl}</span>
                <span className="inline-flex flex-wrap items-center gap-1">
                  <span>--header &quot;Authorization: Bearer </span>
                  <HoverRevealToken token={resolvedToken} />
                  <span>&quot;</span>
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--ink-muted)]">
              {snippetTab === "url"
                ? "Pasa el mouse por encima para ver el token completo. Usa este enlace directo solo si tu asistente no permite ingresar headers por separado."
                : "Pasa el mouse sobre el bloque para ver el token completo o copia el código listo para Antigravity, Cursor, Claude o VS Code."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {copyTokenValue.length > 0 ? (
                <CopyTextButton value={copyTokenValue} label="Copiar token" />
              ) : null}
              <CopyTextButton value={copyableSnippet} label="Copiar código" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <h3 className="text-base font-bold">Permisos otorgados</h3>

        <div className="flex flex-col gap-2">
          {permissionRows.map((row) => (
            <div
              key={row.key}
              className="flex flex-col gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0">
                <p className="font-bold">{row.title}</p>
                <p className="text-sm text-[var(--ink-muted)]">{row.desc}</p>
              </div>
              <div
                role="group"
                aria-label={`Permiso ${row.title}`}
                className="segmented !grid w-full shrink-0 grid-cols-3 lg:w-[27rem]"
              >
                {row.slots.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={slot.disabled}
                    aria-pressed={slot.pressed}
                    onClick={slot.onClick}
                    className="segment text-xs disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        dialogRef={rotateDialog.dialogRef}
        brand="panel"
        tone="accent"
        badge="Rotación de token"
        icon={<RefreshCw className="size-5" />}
        title="¿Estás seguro de regenerar el token MCP?"
        description="El token anterior dejará de funcionar de inmediato y tendrás que actualizarlo en los asistentes conectados."
        confirmLabel="Sí, regenerar"
        cancelLabel="Cancelar"
        emphasizeCancel
        onClose={rotateDialog.handleDialogClose}
      />
    </section>
  );
}
