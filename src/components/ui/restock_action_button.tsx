import type { MouseEvent, ReactElement } from "react";
import { Check } from "lucide-react";

type RestockActionButtonProps = {
  disabled: boolean;
  isLoading: boolean;
  size?: "tile" | "compact";
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
};

export function RestockActionButton({
  disabled,
  isLoading,
  size = "tile",
  onClick,
}: RestockActionButtonProps): ReactElement {
  const sizeClass =
    size === "tile"
      ? "h-16 w-20 gap-1 text-xs"
      : "h-11 w-20 gap-0.5 text-[11px]";
  const iconClass = size === "tile" ? "size-5 stroke-[2.5]" : "size-3.5 stroke-[2.5]";

  return (
    <button
      type="button"
      disabled={disabled || isLoading}
      onClick={onClick}
      className={`flex ${sizeClass} shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border border-[var(--brand-green-border)] bg-[var(--brand-green)] font-semibold text-[var(--brand-green-ink)] shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <Check className={iconClass} />
      <span>{isLoading ? "..." : "Repuesto"}</span>
    </button>
  );
}
