import { useState, type ReactElement } from "react";
import { Minus, Package, Plus } from "lucide-react";
import type { ProductSpec } from "../../services/api_client";

export type ProductCardProps = {
  product: ProductSpec;
  availableOnline: number;
  cartQuantity: number;
  onAdd: () => void;
  onChangeQty: (qty: number) => void;
  onOpenDetail: () => void;
  featuredBadge?: string;
};

type ProductImageBoxProps = {
  imageUrl: string;
  alt: string;
  className?: string;
  paddingClassName?: string;
  iconClassName?: string;
};

const clpFormatter = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

export function formatClp(amount: number): string {
  return clpFormatter.format(amount);
}

export function ProductImageBox({
  imageUrl,
  alt,
  className = "",
  paddingClassName = "p-3",
  iconClassName = "size-10 text-[#6f5d54]",
}: ProductImageBoxProps): ReactElement {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showFallback = imageUrl.trim().length === 0 || failedUrl === imageUrl;

  return (
    <div
      className={`grid place-items-center overflow-hidden rounded-xl bg-white ${paddingClassName} ${className}`}
    >
      {showFallback ? (
        <div className="flex flex-col items-center justify-center gap-1 text-[#6f5d54]">
          <Package aria-hidden="true" className={iconClassName} />
          <span className="sr-only">{alt}</span>
        </div>
      ) : (
        <img
          src={imageUrl}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(imageUrl)}
          className="size-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
        />
      )}
    </div>
  );
}

export function ProductCard({
  product,
  availableOnline,
  cartQuantity,
  onAdd,
  onChangeQty,
  onOpenDetail,
  featuredBadge,
}: ProductCardProps): ReactElement {
  const isOutOfStock = availableOnline <= 0;
  const isLowStock = availableOnline > 0 && availableOnline <= 5;

  const availabilityLabel = isOutOfStock
    ? "Agotado"
    : isLowStock
      ? "Pocas unidades"
      : "Disponible";

  const availabilityDotClass = isOutOfStock
    ? "bg-[var(--signal-critical)]"
    : isLowStock
      ? "bg-[var(--cuadra-accent)]"
      : "bg-[var(--state-ok)]";

  const availabilityTextClass = isOutOfStock
    ? "text-[var(--signal-critical)]"
    : isLowStock
      ? "text-[var(--cuadra-accent-text)]"
      : "text-[var(--ink-secondary)]";

  return (
    <article className="flex h-full flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3 transition-colors hover:border-[var(--border-strong)]">
      <div className="relative mb-3">
        <button
          type="button"
          onClick={onOpenDetail}
          aria-label={`Ver detalle de ${product.name}`}
          className="group block w-full cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <ProductImageBox
            imageUrl={product.image_url}
            alt={product.name}
            className="aspect-square w-full"
            paddingClassName="p-4"
          />
        </button>

        {featuredBadge !== undefined && featuredBadge.trim().length > 0 ? (
          <span className="pointer-events-none absolute start-2.5 top-2.5 rounded-full bg-[#231712] px-2.5 py-0.5 text-xs font-bold text-white">
            {featuredBadge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        <p className="font-price text-2xl">
          {formatClp(product.price_clp)}
        </p>

        <p className="text-sm text-[var(--ink-muted)]">
          {product.brand}
        </p>

        <h3 className="text-[0.9375rem] font-bold leading-snug text-[var(--ink-primary)]">
          <button
            type="button"
            onClick={onOpenDetail}
            className="line-clamp-2 cursor-pointer text-left transition-colors hover:text-[var(--cuadra-accent-text)]"
          >
            {product.name}
          </button>
        </h3>

        <div className="mt-auto flex items-center gap-1.5 pt-2 text-sm">
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${availabilityDotClass}`}
          />
          <span className={`tabular-nums ${availabilityTextClass}`}>
            {availabilityLabel}
          </span>
        </div>
      </div>

      <div className="mt-3">
        {cartQuantity > 0 ? (
          <div
            role="group"
            aria-label={`Cantidad de ${product.name} en el carrito`}
            className="flex w-full items-center justify-between rounded-full bg-[var(--surface-elevated)]"
          >
            <button
              type="button"
              aria-label={
                cartQuantity === 1
                  ? `Quitar ${product.name} del carrito`
                  : `Disminuir cantidad de ${product.name}`
              }
              onClick={() => onChangeQty(cartQuantity - 1)}
              className="step-button hover:bg-[var(--surface-sunken)]"
            >
              <Minus aria-hidden="true" className="size-4" />
            </button>
            <span className="tabular-nums text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {cartQuantity}
            </span>
            <button
              type="button"
              aria-label={`Aumentar cantidad de ${product.name}`}
              disabled={cartQuantity >= availableOnline}
              onClick={() => onChangeQty(cartQuantity + 1)}
              className="step-button bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)]"
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={onAdd}
            aria-label={isOutOfStock ? `${product.name} agotado` : `Agregar ${product.name} al carrito`}
            className="btn-cuadra w-full"
          >
            {isOutOfStock ? "Agotado" : "Agregar"}
          </button>
        )}
      </div>
    </article>
  );
}
