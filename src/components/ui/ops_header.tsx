import type { ReactElement } from "react";

type OpsHeaderProps = {
  brandName?: string;
  storeLabel?: string;
};

export function OpsHeader({
  brandName = "GoodStock",
  storeLabel = "Tienda",
}: OpsHeaderProps): ReactElement {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <img
          src="/favicon.svg"
          alt={brandName}
          className="block size-9 rounded-xl shadow-sm"
        />
        <div className="flex items-baseline gap-2">
          <h1 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">
            {brandName}
          </h1>
          <span className="text-sm font-medium text-[var(--ink-secondary)]">
            {storeLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
