import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom";
  className?: string;
}

const SIDE: Record<NonNullable<TooltipProps["side"]>, string> = {
  top: "bottom-full mb-2",
  bottom: "top-full mt-2",
};

/**
 * Light tooltip. Revealed on hover and on focus-within so keyboard users
 * get the same hint. The trigger keeps its own accessible name; the bubble
 * is decorative for assistive tech to avoid duplicate announcements.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: TooltipProps) {
  return (
    <span className="group/tooltip relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute left-1/2 z-50 w-max max-w-56 -translate-x-1/2 rounded-md bg-ink px-2.5 py-1.5 text-center text-xs font-semibold text-white opacity-0 shadow-card transition-all duration-150",
          "group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100",
          SIDE[side],
          className,
        )}
      >
        {content}
      </span>
    </span>
  );
}