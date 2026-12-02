import * as React from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Purely decorative crossword board used as brand imagery on the landing
 * hero and game-mode previews. Rendered as a CSS grid; hidden from assistive
 * tech since it carries no real information.
 */
const GRID = [
  [".", "C", "A", "R", "I", "."],
  [".", ".", "#", ".", "A", "."],
  ["G", "U", "R", "U", "K", "."],
  [".", ".", "#", ".", "A", "."],
  ["S", "K", "O", "R", ".", "."],
  [".", ".", ".", ".", ".", "."],
];

const HIGHLIGHT = new Set(["1-1", "1-2", "1-3", "1-4", "2-4"]);

export interface MiniCrosswordProps {
  className?: string;
  cellClassName?: string;
}

export function MiniCrossword({
  className,
  cellClassName,
}: MiniCrosswordProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid grid-cols-6 gap-1.5 rounded-card bg-board p-3 shadow-[inset_0_3px_10px_rgba(0,0,0,0.25)]",
        className,
      )}
    >
      {GRID.flatMap((row, r) =>
        row.map((cell, c) => {
          if (cell === "#") {
            return <span key={`${r}-${c}`} className="aspect-square" />;
          }
          const isFilled = cell !== ".";
          const isHighlight = HIGHLIGHT.has(`${r}-${c}`);
          return (
            <span
              key={`${r}-${c}`}
              className={cn(
                "flex aspect-square items-center justify-center rounded-[5px] font-display text-sm font-extrabold",
                isFilled
                  ? isHighlight
                    ? "bg-brand-500 text-white shadow-sm"
                    : "bg-surface text-ink shadow-sm"
                  : "bg-transparent",
                cellClassName,
              )}
            >
              {isFilled ? cell : ""}
            </span>
          );
        }),
      )}
    </div>
  );
}