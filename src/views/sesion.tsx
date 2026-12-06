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
        <label className="flex flex-col gap-1.5">
          <span className="font-bold">Nombre del operador</span>
          <input
            type="text"
            required
            maxLength={64}
            value={operatorName}
            onChange={(event) => setOperatorName(event.target.value)}
            className="min-h-12 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-bold">Sucursal o tienda</span>
          <input
            type="text"
            required
            maxLength={64}
            value={storeName}
            onChange={(event) => setStoreName(event.target.value)}
            className="min-h-12 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base"
          />
        </label>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="font-bold">Rol</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(
            [
              {
                id: "SUPERVISOR",
                title: "Supervisor",
                desc: "Envía reposiciones, revisa alertas y ajusta la tienda.",
              },
              {
                id: "RESTOCKER",
                title: "Reponedor",
                desc: "Repone en los pasillos y confirma lo hecho.",
              },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={role === option.id}
              onClick={() => setRole(option.id)}
              className={`cursor-pointer rounded-md border-2 p-3 text-left ${
                role === option.id
                  ? "border-[var(--action)] bg-[var(--action-soft)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
              }`}
            >
              <div className="font-bold">{option.title}</div>
              <div className="mt-0.5 text-sm text-[var(--ink-muted)]">{option.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-3">
        <div>
          <p className="font-bold">Turno activo en sala</p>
          <p className="text-[var(--ink-muted)]">
            Desmárcalo para pausar o cerrar tu turno.
          </p>
        </div>
        <input
          type="checkbox"
          checked={active}
          onChange={(event) => setActive(event.target.checked)}
          className="size-6 shrink-0 accent-[var(--action)]"
        />
      </label>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isBusy}
          className="btn btn-primary"
        >
          <Save aria-hidden="true" className="size-4" />
          <span>Guardar cambios</span>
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
        <h1 className="text-2xl font-extrabold">Sesión</h1>
        <p className="text-[var(--ink-secondary)]">Quién está de turno y en qué tienda.</p>
      </div>

      <section className="flex flex-col gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <UserCheck className="size-5 text-[var(--state-ok)]" />
          <div>
            <div className="font-bold">
              {operatorSession?.operator_name ?? "Operador de turno"}
            </div>
            <div className="text-sm text-[var(--ink-muted)]">
              {operatorSession?.role === "RESTOCKER" ? "Reponedor" : "Supervisor"},{" "}
              {operatorSession?.active ? "turno activo" : "en pausa"}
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
          <p className="text-[var(--ink-secondary)]">Cargando tu sesión. Si no aparece, vuelve a cargar la página.</p>
        )}
      </section>
    </div>
  );
}
