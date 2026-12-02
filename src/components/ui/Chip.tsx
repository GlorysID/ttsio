import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type ChipTone =
  | "neutral"
  | "brand"
  | "teal"
  | "gold"
  | "purple"
  | "cyan";

const TONE: Record<ChipTone, string> = {
  neutral: "bg-surface border-line text-ink-secondary",
  brand: "bg-brand-50 border-brand-100 text-brand-600",
  teal: "bg-teal-50 border-teal-100 text-teal-600",
  gold: "bg-gold-50 border-gold-100 text-gold-600",
  purple: "bg-purple-50 border-purple-100 text-purple-600",
  cyan: "bg-cyan-50 border-cyan-100 text-cyan-600",
};

const TONE_ACTIVE: Record<ChipTone, string> = {
  neutral: "bg-ink border-ink text-white",
  brand: "bg-brand-700 border-brand-700 text-white",
  teal: "bg-teal-500 border-teal-500 text-white",
  gold: "bg-gold-500 border-gold-500 text-ink",
  purple: "bg-purple-500 border-purple-500 text-white",
  cyan: "bg-cyan-500 border-cyan-500 text-white",
};

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ChipTone;
  active?: boolean;
}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  function Chip(
    { tone = "neutral", active = false, className, children, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type="button"
        aria-pressed={active}
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded-pill border px-4 py-1.5 text-[13px] font-bold whitespace-nowrap transition-all duration-150 ease-out",
          "focus-visible:outline-2.5 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
          "active:scale-[0.98]",
          active ? TONE_ACTIVE[tone] : `${TONE[tone]} hover:border-ink-muted hover:text-ink`,
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);