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
  iconClassName = "size-10 text-zinc-400",
}: ProductImageBoxProps): ReactElement {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showFallback = imageUrl.trim().length === 0 || failedUrl === imageUrl;

  return (
    <div
      className={`grid place-items-center overflow-hidden rounded-xl bg-white ${paddingClassName} ${className}`}
    >
      {showFallback ? (
        <div className="flex flex-col items-center justify-center gap-1 text-zinc-400">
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
  const isLowStock = availableOnline > 0 && availableOnline <= 4;

  const availabilityLabel = isOutOfStock
    ? "Agotado"
    : isLowStock
      ? `Últimas ${availableOnline} un.`
      : "Disponible";

  const availabilityDotClass = isOutOfStock
    ? "bg-[var(--signal-critical)]"
    : isLowStock
      ? "bg-[var(--cuadra-accent)]"
      : "bg-[var(--brand-green)]";

  const availabilityTextClass = isOutOfStock
    ? "text-[var(--signal-critical)]"
    : isLowStock
      ? "text-[var(--cuadra-accent)]"
      : "text-[var(--ink-secondary)]";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3.5 transition-colors hover:border-[var(--border-strong)]">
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
          <span className="pointer-events-none absolute start-2.5 top-2.5 rounded-full bg-zinc-950 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
            {featuredBadge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        <p className="font-mono text-lg font-bold tracking-tight tabular-nums text-[var(--ink-primary)]">
          {formatClp(product.price_clp)}
        </p>

        <p className="text-xs font-medium text-[var(--ink-secondary)]">
          {product.brand}
        </p>

        <h3 className="text-sm font-medium leading-snug text-[var(--ink-primary)]">
          <button
            type="button"
            onClick={onOpenDetail}
            className="line-clamp-2 cursor-pointer text-left transition-colors hover:text-[var(--cuadra-accent)]"
          >
            {product.name}
          </button>
        </h3>

        <div className="mt-auto flex items-center gap-1.5 pt-2 text-xs font-medium">
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${availabilityDotClass}`}
          />
          <span className={`font-mono tabular-nums ${availabilityTextClass}`}>
            {availabilityLabel}
          </span>
        </div>
      </div>

      <div className="mt-3">
        {cartQuantity > 0 ? (
          <div
            role="group"
            aria-label={`Cantidad de ${product.name} en el carrito`}
            className="flex h-10 w-full items-center justify-between rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-1.5"
          >
            <button
              type="button"
              aria-label={
                cartQuantity === 1
                  ? `Quitar ${product.name} del carrito`
                  : `Disminuir cantidad de ${product.name}`
              }
              onClick={() => onChangeQty(cartQuantity - 1)}
              className="grid size-7 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-panel)]"
            >
              <Minus aria-hidden="true" className="size-4" />
            </button>
            <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {cartQuantity}
            </span>
            <button
              type="button"
              aria-label={`Aumentar cantidad de ${product.name}`}
              disabled={cartQuantity >= availableOnline}
              onClick={() => onChangeQty(cartQuantity + 1)}
              className="grid size-7 cursor-pointer place-items-center rounded-full bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)] transition-colors hover:bg-[var(--cuadra-accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={onAdd}
            className={`inline-flex h-10 w-full items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors ${
              isOutOfStock
                ? "cursor-not-allowed border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-muted)]"
                : "cursor-pointer bg-[var(--cuadra-accent)] text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
            }`}
          >
            {isOutOfStock ? "Agotado" : "Agregar al carrito"}
          </button>
        )}
      </div>
    </article>
  );
}
