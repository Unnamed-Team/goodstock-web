import type { ReactElement } from "react";
import Link from "next/link";
import { CuadraLogo } from "./cuadra_logo";

export function StoreFooter(): ReactElement {
  return (
    <footer className="mt-12 border-t border-[var(--border-subtle)] bg-[var(--surface-panel)]">
      <div className="mx-auto max-w-[90rem] px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          <div className="space-y-2.5">
            <h2 className="font-display text-base font-extrabold">
              Sucursales
            </h2>
            <ul className="space-y-1.5 text-sm text-[var(--ink-secondary)]">
              <li>Sucursal Centro</li>
              <li>Lunes a domingo, 08:00 a 22:00 hrs</li>
              <li>Retiro en tienda en minutos</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-display text-base font-extrabold">
              Ayuda
            </h2>
            <ul className="space-y-1.5 text-sm text-[var(--ink-secondary)]">
              <li>
                <Link
                  href="/tienda/carrito"
                  className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-[var(--ink-primary)]"
                >
                  Revisar mi carrito
                </Link>
              </li>
              <li>Cambios y devoluciones en sucursal</li>
              <li>Cobertura de despacho urbano</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-display text-base font-extrabold">
              Cuadra
            </h2>
            <ul className="space-y-1.5 text-sm text-[var(--ink-secondary)]">
              <li>
                <Link
                  href="/tienda"
                  className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-[var(--ink-primary)]"
                >
                  Catálogo de tienda
                </Link>
              </li>
              <li>
                <Link
                  href="/panel/reposiciones"
                  className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-[var(--ink-primary)]"
                >
                  Panel operativo
                </Link>
              </li>
              <li>Stock sincronizado en tiempo real</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6">
          <CuadraLogo />
          <p className="text-xs text-[var(--ink-muted)]">
            © 2026 Cuadra. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
