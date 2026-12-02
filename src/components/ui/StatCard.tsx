import * as React from "react";
import { cn } from "@/lib/utils/cn";
import type { BadgeTone } from "./Badge";

const ICON_TONE: Record<BadgeTone, string> = {
  brand: "bg-brand-50 text-brand-500",
  teal: "bg-teal-50 text-teal-600",
  gold: "bg-gold-50 text-gold-600",
  purple: "bg-purple-50 text-purple-600",
  cyan: "bg-cyan-50 text-cyan-600",
  danger: "bg-danger-50 text-danger-600",
  neutral: "bg-page text-ink-secondary",
};

export interface StatCardProps {
  icon?: React.ReactNode;
  tone?: BadgeTone;
  label: string;
  value: React.ReactNode;
  hint?: string;
  /** Small trend note under the value, coloured by sentiment. */
  trend?: { text: string; positive?: boolean };
  className?: string;
}

export function StatCard({
  icon,
  tone = "brand",
  label,
  value,
  hint,
  trend,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-card border border-line bg-surface p-5 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-hover",
        className,
      )}
    >
      {icon && (
        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-md [&>svg]:size-6",
            ICON_TONE[tone],
          )}
        >
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
          {label}
        </p>
        <p className="font-display text-2xl leading-tight font-extrabold text-ink">
          {value}
        </p>
        {hint && <p className="mt-0.5 text-xs text-ink-secondary">{hint}</p>}
        {trend && (
          <p
            className={cn(
              "mt-0.5 text-xs font-bold",
              trend.positive ? "text-success-500" : "text-danger-500",
            )}
          >
            {trend.text}
          </p>
        )}
      </div>
    </div>
  );
}