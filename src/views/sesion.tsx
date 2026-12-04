"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import { Save, UserCheck } from "lucide-react";
import { useGoodStockStore } from "../lib/ws_store";
import type { OperatorRole, OperatorSession } from "../services/api_client";

type SessionFormProps = {
  session: OperatorSession;
  isBusy: boolean;
  onSave: (
    operatorName: string,
    role: OperatorRole,
    storeName: string,
    active: boolean,
  ) => Promise<void>;
};

function SessionEditorForm({ session, isBusy, onSave }: SessionFormProps): ReactElement {
  const [operatorName, setOperatorName] = useState(session.operator_name);
  const [role, setRole] = useState<OperatorRole>(session.role);
  const [storeName, setStoreName] = useState(session.store_name);
  const [active, setActive] = useState(session.active);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void onSave(operatorName, role, storeName, active);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-xs">
          <span className="font-medium text-[var(--ink-primary)]">Nombre del operador</span>
          <input
            type="text"
            required
            maxLength={64}
            value={operatorName}
            onChange={(event) => setOperatorName(event.target.value)}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-xs text-[var(--ink-primary)]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs">
          <span className="font-medium text-[var(--ink-primary)]">Sucursal / Tienda</span>
          <input
            type="text"
            required
            maxLength={64}
            value={storeName}
            onChange={(event) => setStoreName(event.target.value)}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-xs text-[var(--ink-primary)]"
          />
        </label>
      </div>

      <div className="flex flex-col gap-1.5 text-xs">
        <span className="font-medium text-[var(--ink-primary)]">Rol operativo</span>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              {
                id: "SUPERVISOR",
                title: "Supervisor",
                desc: "Control de reposición, conciliación de alertas y parámetros.",
              },
              {
                id: "RESTOCKER",
                title: "Reponedor",
                desc: "Ejecución en pasillo y confirmación de reposiciones.",
              },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setRole(option.id)}
              className={`cursor-pointer rounded-lg border p-3 text-left transition-colors ${
                role === option.id
                  ? "border-[var(--brand-green-border)] bg-[var(--brand-green)]/12"
                  : "border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
              }`}
            >
              <div className="font-semibold text-[var(--ink-primary)]">{option.title}</div>
              <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">{option.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-xs">
        <div>
          <p className="font-medium text-[var(--ink-primary)]">Turno activo en sala</p>
          <p className="text-[var(--ink-muted)]">
            Desactívalo para marcar pausa o cierre de turno sin salir del panel.
          </p>
        </div>
        <input
          type="checkbox"
          checked={active}
          onChange={(event) => setActive(event.target.checked)}
          className="size-4 accent-[var(--brand-green)]"
        />
      </label>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isBusy}
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--brand-green-border)] bg-[var(--brand-green)] px-4 text-xs font-semibold text-[var(--brand-green-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Save className="size-3.5" />
          <span>Actualizar sesión</span>
        </button>
      </div>
    </form>
  );
}

export function SesionPage(): ReactElement {
  const operatorSession = useGoodStockStore((state) => state.operatorSession);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const saveSession = useGoodStockStore((state) => state.saveSession);

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--ink-primary)]">
          Sesión y turno operativo
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Datos del operador activo, rol de turno y sucursal asignada.
        </p>
      </div>

      <section className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <UserCheck className="size-5 text-[var(--brand-green-text)]" />
          <div className="text-xs">
            <div className="font-semibold text-[var(--ink-primary)]">
              {operatorSession?.operator_name ?? "Operador Turno"}
            </div>
            <div className="font-mono text-[11px] text-[var(--ink-muted)]">
              {operatorSession?.active ? "Turno activo" : "En pausa"} ·{" "}
              {operatorSession?.role === "RESTOCKER" ? "Reponedor" : "Supervisor"}
            </div>
          </div>
        </div>

        {operatorSession !== null ? (
          <SessionEditorForm
            key={operatorSession.updated_at_ms}
            session={operatorSession}
            isBusy={pendingAction !== null}
            onSave={(operatorName, role, storeName, active) =>
              saveSession({
                operator_name: operatorName,
                role,
                store_name: storeName,
                active,
              })
            }
          />
        ) : (
          <p className="text-xs text-[var(--ink-muted)]">Cargando sesión...</p>
        )}
      </section>
    </div>
  );
}
