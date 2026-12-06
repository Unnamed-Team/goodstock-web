import { useCallback, useId, type ReactElement } from "react";
import { Search, ShoppingCart, Store, Tag, UserCircle2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useNativeDialog } from "../../hooks/use_native_dialog";
import { APP_ROUTES } from "../../routes_config";
import { ConfirmDialog } from "../ui/confirm_dialog";
import { CuadraLogo } from "./cuadra_logo";

export type StoreHeaderProps = {
  storeName: string;
  dealsOnly: boolean;
  searchQuery: string;
  cartCount: number;
  onToggleDeals: () => void;
  onSearchChange: (q: string) => void;
  onGoHome: () => void;
};

export function StoreHeader({
  storeName,
  dealsOnly,
  searchQuery,
  cartCount,
  onToggleDeals,
  onSearchChange,
  onGoHome,
}: StoreHeaderProps): ReactElement {
  const router = useRouter();
  const searchInputId = useId();
  const accountTooltipId = useId();

  const handleResolveAccountDialog = useCallback(
    (outcome: string): void => {
      if (outcome === "confirm") {
        router.push(APP_ROUTES.reposiciones);
      }
    },
    [router],
  );

  const {
    dialogRef: accountDialogRef,
    openDialog: openAccountDialog,
    handleDialogClose: handleAccountDialogClose,
  } = useNativeDialog(handleResolveAccountDialog);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-panel)]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-4">
        <button
          type="button"
          onClick={onGoHome}
          aria-label={`Ir al inicio de ${storeName}`}
          className="flex min-h-11 cursor-pointer items-center rounded-lg"
        >
          <CuadraLogo />
        </button>

        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="order-last w-full lg:order-none lg:mx-auto lg:w-auto lg:max-w-xl lg:flex-1"
        >
          <label htmlFor={searchInputId} className="sr-only">
            Buscar productos
          </label>
          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 size-4 text-[var(--ink-muted)]"
            />
            <input
              id={searchInputId}
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.currentTarget.value)}
              placeholder="¿Qué necesitas hoy?"
              className="h-11 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] ps-10 pe-11 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery.length > 0 ? (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => onSearchChange("")}
                className="absolute end-0 grid size-11 cursor-pointer place-items-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-panel)] hover:text-[var(--ink-primary)]"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </form>

        <div className="ms-auto flex items-center gap-1 sm:gap-2 lg:ms-0">
          <button
            type="button"
            aria-pressed={dealsOnly}
            onClick={onToggleDeals}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-bold ${
              dealsOnly
                ? "bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)]"
            }`}
          >
            <Tag aria-hidden="true" className="size-4 shrink-0" />
            <span>Ofertas</span>
          </button>

          <div className="group relative">
            <button
              type="button"
              aria-describedby={accountTooltipId}
              onClick={openAccountDialog}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-transparent px-2 sm:px-3 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
            >
              <UserCircle2 aria-hidden="true" className="size-4 shrink-0" />
              <span className="sr-only sm:not-sr-only">Cuenta</span>
            </button>
            <span
              id={accountTooltipId}
              role="tooltip"
              className="pointer-events-none absolute top-full right-0 z-40 mt-2 hidden w-max rounded-lg border border-[var(--border-strong)] bg-[var(--surface-panel)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] opacity-0 shadow-md transition-opacity [@media(hover:hover)_and_(pointer:fine)]:md:block [@media(hover:hover)_and_(pointer:fine)]:md:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:md:group-focus-within:opacity-100"
            >
              Ir al panel de empleados
            </span>
          </div>

          <Link
            href="/tienda/carrito"
            aria-label={`Carrito de compras, ${cartCount} ${cartCount === 1 ? "producto" : "productos"}`}
            className="relative inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
          >
            <ShoppingCart aria-hidden="true" className="size-4 shrink-0" />
            <span
              className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 tabular-nums text-xs font-bold ${
                cartCount > 0
                  ? "bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)]"
                  : "bg-[var(--surface-panel)] text-[var(--ink-secondary)]"
              }`}
            >
              {cartCount}
            </span>
          </Link>
        </div>
      </div>

      <ConfirmDialog
        dialogRef={accountDialogRef}
        brand="storefront"
        tone="accent"
        badge="Portal interno de Cuadra"
        icon={<Store className="size-5" />}
        title="¿Ir al panel de empleados?"
        description="Saldrás de la tienda virtual para ingresar al panel operativo de inventario y reposiciones."
        confirmLabel="Ir al panel de empleados"
        cancelLabel="Seguir en la tienda"
        onClose={handleAccountDialogClose}
      />
    </header>
  );
}
