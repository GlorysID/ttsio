import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type ProgressTone =
  | "brand"
  | "teal"
  | "gold"
  | "purple"
  | "cyan"
  | "danger";

const FILL: Record<ProgressTone, string> = {
  brand: "bg-brand-500",
  teal: "bg-teal-500",
  gold: "bg-gold-500",
  purple: "bg-purple-500",
  cyan: "bg-cyan-500",
  danger: "bg-danger-500",
};

export interface ProgressBarProps {
  /** Current value, 0–100. Values are clamped. */
  value: number;
  tone?: ProgressTone;
  size?: "sm" | "md" | "lg";
  label?: string;
  /** Renders the label + percentage row above the track. */
  showValue?: boolean;
  /** Accessible name when no visible label is rendered. */
  ariaLabel?: string;
  className?: string;
}

const HEIGHT = { sm: "h-1.5", md: "h-2.5", lg: "h-3.5" } as const;

export function ProgressBar({
  value,
  tone = "brand",
  size = "md",
  label,
  showValue = false,
  ariaLabel,
  className,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, Math.round(value)));

  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between text-[13px] font-bold">
          {label && <span className="text-ink">{label}</span>}
          {showValue && <span className="text-ink-secondary">{pct}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={ariaLabel ?? label ?? "Kemajuan"}
        className={cn(
          "w-full overflow-hidden rounded-pill bg-line",
          HEIGHT[size],
        )}
      >
        <div
          className={cn(
            "h-full rounded-pill transition-[width] duration-500 ease-out",
            FILL[tone],
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}