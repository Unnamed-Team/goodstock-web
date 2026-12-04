import { useState, type ReactElement } from "react";

export type PromoBannersProps = {
  onAddCombo: (skuIds: string[]) => void;
  onSelectCategory: (cat: string) => void;
};

type PromoBannerSpec = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  skuIds: string[];
  category: string;
  categoryActionLabel: string;
};

const PROMO_BANNERS: readonly PromoBannerSpec[] = [
  {
    id: "pack-completos",
    title: "Pack Once de Completos",
    description:
      "Pan de completo Ideal, vienesas San Jorge, palta Hass y mayo Kraft en un solo toque.",
    imageUrl: "/storefront/banners/pack-completos.webp",
    skuIds: [
      "SKU-PAN-COMPLETO",
      "SKU-VIENESA-5UN",
      "SKU-PALTA-HASS",
      "SKU-MAYO-KRAFT",
    ],
    category: "Panadería",
    categoryActionLabel: "Ver Panadería",
  },
  {
    id: "pack-pastas",
    title: "Pack Almuerzo de Pastas",
    description:
      "Spaghetti N°5 Carozzi, salsa Pomarola italiana y queso parmesano Colun listos para servir.",
    imageUrl: "/storefront/banners/pack-pastas.webp",
    skuIds: [
      "SKU-FIDEOS-CAROZZI",
      "SKU-SALSA-POMAROLA",
      "SKU-QUESO-RALLADO",
    ],
    category: "Despensa",
    categoryActionLabel: "Ver Despensa",
  },
];

export function PromoBanners({
  onAddCombo,
  onSelectCategory,
}: PromoBannersProps): ReactElement {
  const [failedBanners, setFailedBanners] = useState<Record<string, true>>({});

  return (
    <section
      aria-label="Packs recomendados"
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      {PROMO_BANNERS.map((banner) => {
        const imageFailed = failedBanners[banner.id] === true;
        return (
          <article
            key={banner.id}
            className="relative flex min-h-56 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-zinc-950"
          >
            {!imageFailed ? (
              <img
                src={banner.imageUrl}
                alt=""
                aria-hidden="true"
                decoding="async"
                onError={() =>
                  setFailedBanners((prev) =>
                    prev[banner.id] === true
                      ? prev
                      : { ...prev, [banner.id]: true },
                  )
                }
                className="pointer-events-none absolute inset-0 size-full object-cover object-right"
              />
            ) : null}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/92 via-48% to-zinc-950/15"
            />

            <div className="relative z-10 flex max-w-[78%] flex-col justify-between gap-4 p-5 sm:max-w-[56%] sm:p-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold tracking-tight text-zinc-50 sm:text-2xl">
                  {banner.title}
                </h2>
                <p className="text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  {banner.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onAddCombo(banner.skuIds)}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full bg-[var(--cuadra-accent)] px-4 py-2 text-xs font-semibold text-[var(--cuadra-accent-ink)] transition-colors hover:bg-[var(--cuadra-accent-hover)] sm:text-sm"
                >
                  Agregar pack al carrito
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCategory(banner.category)}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
                >
                  {banner.categoryActionLabel}
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
