import { useState, type ReactElement } from "react";
import { LayoutGrid, ShoppingBag } from "lucide-react";

export type CategoryStripProps = {
  categories: string[];
  selectedCategory: string | null;
  onSelectCategory: (cat: string | null) => void;
};

const CATEGORY_IMAGE_BY_SLUG: Record<string, string> = {
  panaderia: "/storefront/categories/panaderia.webp",
  cecinas: "/storefront/categories/cecinas.webp",
  verduras: "/storefront/categories/verduras.webp",
  despensa: "/storefront/categories/despensa.webp",
  lacteos: "/storefront/categories/lacteos.webp",
  bebidas: "/storefront/categories/bebidas.webp",
};

function normalizeCategorySlug(category: string): string {
  return category
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function CategoryStrip({
  categories,
  selectedCategory,
  onSelectCategory,
}: CategoryStripProps): ReactElement {
  const [failedSlugs, setFailedSlugs] = useState<Record<string, true>>({});

  const markFailed = (slug: string): void => {
    setFailedSlugs((prev) => (prev[slug] === true ? prev : { ...prev, [slug]: true }));
  };

  return (
    <section aria-label="Categorías del catálogo" className="space-y-5">
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          aria-pressed={selectedCategory === null}
          onClick={() => onSelectCategory(null)}
          className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
            selectedCategory === null
              ? "border-[var(--cuadra-accent)] bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)]"
              : "border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          }`}
        >
          Todo
        </button>
        {categories.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectCategory(category)}
              className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? "border-[var(--cuadra-accent)] bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      <div className="flex items-start gap-4 overflow-x-auto px-1 py-1 sm:gap-6">
        <button
          type="button"
          aria-pressed={selectedCategory === null}
          onClick={() => onSelectCategory(null)}
          className="group flex shrink-0 cursor-pointer flex-col items-center gap-2 text-center"
        >
          <span
            className={`grid size-16 place-items-center rounded-full bg-white transition-transform group-hover:scale-[1.03] sm:size-20 ${
              selectedCategory === null
                ? "ring-2 ring-[var(--cuadra-accent)] ring-offset-2 ring-offset-[var(--surface-canvas)]"
                : "border border-[var(--border-subtle)]"
            }`}
          >
            <LayoutGrid aria-hidden="true" className="size-7 text-zinc-900" />
          </span>
          <span
            className={`text-xs font-medium ${
              selectedCategory === null
                ? "font-semibold text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]"
            }`}
          >
            Todo
          </span>
        </button>

        {categories.map((category) => {
          const slug = normalizeCategorySlug(category);
          const imageUrl = CATEGORY_IMAGE_BY_SLUG[slug];
          const isActive = selectedCategory === category;
          const showFallback = imageUrl === undefined || failedSlugs[slug] === true;

          return (
            <button
              key={category}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectCategory(category)}
              className="group flex shrink-0 cursor-pointer flex-col items-center gap-2 text-center"
            >
              <span
                className={`relative grid size-16 place-items-center overflow-hidden rounded-full bg-white p-2 transition-transform group-hover:scale-[1.03] sm:size-20 ${
                  isActive
                    ? "ring-2 ring-[var(--cuadra-accent)] ring-offset-2 ring-offset-[var(--surface-canvas)]"
                    : "border border-[var(--border-subtle)]"
                }`}
              >
                {showFallback ? (
                  <ShoppingBag aria-hidden="true" className="size-7 text-zinc-700" />
                ) : (
                  <img
                    src={imageUrl}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    onError={() => markFailed(slug)}
                    className="size-full object-contain"
                  />
                )}
              </span>
              <span
                className={`text-xs font-medium ${
                  isActive
                    ? "font-semibold text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]"
                }`}
              >
                {category}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
