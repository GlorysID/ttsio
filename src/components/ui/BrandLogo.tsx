import * as React from "react";
import { cn } from "@/lib/utils/cn";

/**
 * TTSIO brand mark — a crossword tile: a 3×3 grid of cells whose filled cells
 * spell a "T", with one teal cell marking the "solved" tile.
 *
 * Hand-drawn SVG (not an icon-font glyph) so the mark is ownable, reads at
 * 16px (favicon) up to hero size, and echoes the actual crossword board the
 * product is built around. Everything is drawn on a true-square artboard so it
 * fills its slot at any scale.
 */
function Mark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-sm border-[1.5px] border-brand-500 bg-brand-50 text-brand-500",
        className,
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[65%]"
      >
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
      </svg>
    </span>
  );
}

export interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  /** Render the "Portal Guru" sub-label under the wordmark. */
  role?: string;
  /** Render only the mark (no wordmark) — used where space is tight. */
  markOnly?: boolean;
  className?: string;
}

const MARK = {
  sm: "size-7",
  md: "size-[34px]",
  lg: "size-11",
} as const;

const TEXT = {
  sm: "text-lg",
  md: "text-xl",
  lg: "text-2xl",
} as const;

export function BrandLogo({
  size = "md",
  role,
  markOnly = false,
  className,
}: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        className={cn(
          "shrink-0 transition-transform duration-300 ease-out hover:scale-[1.06] hover:rotate-[-3deg]",
          MARK[size],
        )}
      >
        <Mark className="size-full" />
      </span>
      {!markOnly && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-display font-extrabold tracking-tight text-brand-500",
              TEXT[size],
            )}
          >
            TTSIO
          </span>
          {role && (
            <span className="mt-0.5 text-[10px] font-extrabold tracking-[0.08em] text-ink-secondary uppercase">
              {role}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
