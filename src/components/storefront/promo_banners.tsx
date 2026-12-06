import type { ReactElement } from "react";
import type { ProductSpec } from "../../services/api_client";
import { ProductImageBox } from "./product_card";

export type PromoBannersProps = {
  productsBySku: Record<string, ProductSpec>;
  onAddCombo: (skuIds: string[]) => void;
  onSelectCategory: (cat: string) => void;
};

type PromoBannerSpec = {
  id: string;
  title: string;
  description: string;
  surface: string;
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
    surface: "bg-[#ffe1cf]",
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
    surface: "bg-[#ffe9a8]",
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
  productsBySku,
  onAddCombo,
  onSelectCategory,
}: PromoBannersProps): ReactElement {
  return (
    <section aria-label="Packs recomendados" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {PROMO_BANNERS.map((banner) => (
        <article
          key={banner.id}
          className={`flex flex-col justify-between gap-4 rounded-3xl p-5 text-[#231712] sm:p-6 ${banner.surface}`}
        >
          <div className="space-y-1">
            <h2 className="text-2xl font-extrabold leading-tight">{banner.title}</h2>
            <p className="max-w-md text-[0.9375rem]">{banner.description}</p>
          </div>

          <ul className="flex gap-2">
            {banner.skuIds.map((skuId) => {
              const product = productsBySku[skuId];
              return product !== undefined ? (
                <li key={skuId} className="w-full max-w-24">
                  <ProductImageBox
                    imageUrl={product.image_url}
                    alt={product.name}
                    className="aspect-square w-full"
                    paddingClassName="p-1.5"
                    iconClassName="size-6"
                  />
                </li>
              ) : null;
            })}
          </ul>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onAddCombo(banner.skuIds)} className="btn-cuadra">
              Agregar pack al carrito
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory(banner.category)}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-white px-4 text-sm font-bold text-[#231712]"
            >
              {banner.categoryActionLabel}
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
