import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeTone =
  | "brand"
  | "teal"
  | "gold"
  | "purple"
  | "cyan"
  | "danger"
  | "neutral";

const TONE: Record<BadgeTone, string> = {
  brand: "bg-brand-50 text-brand-600",
  teal: "bg-teal-50 text-teal-600",
  gold: "bg-gold-50 text-gold-600",
  purple: "bg-purple-50 text-purple-600",
  cyan: "bg-cyan-50 text-cyan-600",
  danger: "bg-danger-50 text-danger-600",
  neutral: "bg-page text-ink-secondary",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  icon?: React.ReactNode;
  /** Uppercase micro-label style, used for section eyebrows. */
  eyebrow?: boolean;
}

export function Badge({
  tone = "brand",
  icon,
  eyebrow = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill font-extrabold",
        eyebrow
          ? "px-3 py-1 text-[11px] tracking-[0.08em] uppercase"
          : "px-2.5 py-1 text-xs",
        TONE[tone],
        className,
      )}
      {...props}
    >
      {icon && <span className="shrink-0 [&>svg]:size-3.5">{icon}</span>}
      {children}
    </span>
  );
}