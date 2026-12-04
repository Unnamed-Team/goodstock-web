import { useEffect, useId, useRef, useState, type ReactElement } from "react";
import {
  Check,
  ChevronDown,
  MapPin,
  Search,
  ShoppingCart,
  Store,
  Tag,
  Truck,
  UserCircle2,
  X,
} from "lucide-react";
import { Link } from "react-router";
import { CuadraLogo } from "./cuadra_logo";

export type StoreHeaderProps = {
  storeName: string;
  categories: string[];
  selectedCategory: string | null;
  dealsOnly: boolean;
  searchQuery: string;
  fulfillmentMode: "pickup" | "delivery";
  cartCount: number;
  onSelectCategory: (cat: string | null) => void;
  onToggleDeals: () => void;
  onSearchChange: (q: string) => void;
  onFulfillmentChange: (m: "pickup" | "delivery") => void;
  onGoHome: () => void;
};

export function StoreHeader({
  storeName,
  categories,
  selectedCategory,
  dealsOnly,
  searchQuery,
  fulfillmentMode,
  cartCount,
  onSelectCategory,
  onToggleDeals,
  onSearchChange,
  onFulfillmentChange,
  onGoHome,
}: StoreHeaderProps): ReactElement {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuId = useId();
  const searchInputId = useId();

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent): void => {
      const target = event.target;
      if (
        target instanceof Node &&
        dropdownRef.current !== null &&
        !dropdownRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return (): void => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleChooseCategory = (category: string | null): void => {
    onSelectCategory(category);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-panel)]/95 backdrop-blur-md">
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6">
          <div className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
            <MapPin
              aria-hidden="true"
              className="size-3.5 shrink-0 text-[var(--cuadra-accent)]"
            />
            <span className="font-medium text-[var(--ink-primary)]">
              {storeName} · Sucursal Centro
            </span>
          </div>

          <div
            role="group"
            aria-label="Modalidad de entrega"
            className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={fulfillmentMode === "pickup"}
              onClick={() => onFulfillmentChange("pickup")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                fulfillmentMode === "pickup"
                  ? "bg-[var(--ink-primary)] text-[var(--surface-panel)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <Store aria-hidden="true" className="size-3" />
              <span>Retiro en tienda</span>
            </button>
            <button
              type="button"
              aria-pressed={fulfillmentMode === "delivery"}
              onClick={() => onFulfillmentChange("delivery")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                fulfillmentMode === "delivery"
                  ? "bg-[var(--ink-primary)] text-[var(--surface-panel)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <Truck aria-hidden="true" className="size-3" />
              <span>Despacho</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onGoHome}
            aria-label={`Ir al inicio de ${storeName}`}
            className="cursor-pointer rounded-lg p-0.5 transition-opacity hover:opacity-90"
          >
            <CuadraLogo />
          </button>

          <div ref={dropdownRef} className="relative">
            <button
              ref={triggerRef}
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((prev) => !prev)}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                selectedCategory !== null || menuOpen
                  ? "border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
                  : "border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <span>{selectedCategory ?? "Categorías"}</span>
              <ChevronDown
                aria-hidden="true"
                className={`size-4 transition-transform ${menuOpen ? "rotate-180" : ""}`}
              />
            </button>

            {menuOpen ? (
              <div
                id={menuId}
                role="menu"
                aria-label="Categorías de productos"
                className="absolute start-0 top-full z-40 mt-2 w-60 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-1.5 shadow-2xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleChooseCategory(null)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                    selectedCategory === null
                      ? "bg-[var(--cuadra-accent-soft)] font-semibold text-[var(--ink-primary)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span>Todas las categorías</span>
                  {selectedCategory === null ? (
                    <Check
                      aria-hidden="true"
                      className="size-4 text-[var(--cuadra-accent)]"
                    />
                  ) : null}
                </button>
                <hr className="my-1 border-[var(--border-subtle)]" />
                {categories.map((category) => {
                  const isSelected = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="menuitem"
                      onClick={() => handleChooseCategory(category)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                        isSelected
                          ? "bg-[var(--cuadra-accent-soft)] font-semibold text-[var(--ink-primary)]"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      <span>{category}</span>
                      {isSelected ? (
                        <Check
                          aria-hidden="true"
                          className="size-4 text-[var(--cuadra-accent)]"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            aria-pressed={dealsOnly}
            onClick={onToggleDeals}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
              dealsOnly
                ? "border-[var(--cuadra-accent)] bg-[var(--cuadra-accent-soft)] text-[var(--ink-primary)]"
                : "border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Tag
              aria-hidden="true"
              className={`size-4 ${
                dealsOnly ? "text-[var(--cuadra-accent)]" : ""
              }`}
            />
            <span>Ofertas</span>
          </button>
        </div>

        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="order-3 w-full lg:order-2 lg:mx-auto lg:max-w-xl lg:flex-1"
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
              className="h-10 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] ps-10 pe-9 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery.length > 0 ? (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => onSearchChange("")}
                className="absolute end-2 grid size-7 cursor-pointer place-items-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-panel)] hover:text-[var(--ink-primary)]"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </form>

        <div className="order-2 ms-auto flex items-center gap-2 lg:order-3 lg:ms-0">
          <Link
            to="/panel/reposiciones"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-transparent px-3 py-1.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
          >
            <UserCircle2 aria-hidden="true" className="size-4 shrink-0" />
            <span className="hidden sm:inline">Cuenta</span>
          </Link>

          <Link
            to="/tienda/carrito"
            aria-label={`Carrito de compras, ${cartCount} ${cartCount === 1 ? "producto" : "productos"}`}
            className="relative inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
          >
            <ShoppingCart aria-hidden="true" className="size-4 shrink-0" />
            <span
              className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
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
    </header>
  );
}
