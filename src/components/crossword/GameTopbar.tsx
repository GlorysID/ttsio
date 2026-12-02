"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Clock, Lightbulb, Pause } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { IconButton } from "@/components/ui/IconButton";
import { BrandLogo } from "@/components/ui/BrandLogo";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GameTopbarProps {
  /** Title shown in the center of the bar. */
  moduleTitle: string;
  /** 0–100 share of board cells filled in. */
  progressPercent?: number;
  /** How many hints are still available. */
  hintsRemaining: number;
  /** Whether the game clock is paused. */
  paused?: boolean;
  /** Called when the user presses the hint button. */
  onHint?: () => void;
  /** Called when the pause / resume button is pressed. */
  onPause?: () => void;
  /** Called when the exit / back button is pressed. */
  onExit?: () => void;
  className?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function padTwo(n: number): string {
  return String(Math.floor(n)).padStart(2, "0");
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${padTwo(m)}:${padTwo(s)}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function GameTopbar({
  moduleTitle,
  progressPercent = 0,
  hintsRemaining,
  paused = false,
  onHint,
  onPause,
  onExit,
  className,
}: GameTopbarProps) {
  // Internal timer — seconds elapsed.
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (paused) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [paused]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-3",
        "border-b-2 border-line-warm bg-page px-3 py-2.5 sm:px-8 sm:py-3",
        className,
      )}
    >
      {/* Back / exit */}
      <button
        type="button"
        onClick={onExit}
        aria-label="Keluar dari permainan"
        className="flex size-[38px] shrink-0 items-center justify-center rounded-md border-[1.5px] border-line-strong bg-surface text-ink transition-colors hover:bg-field"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
      </button>

      <BrandLogo size="sm" className="hidden sm:inline-flex" />

      {/* Topic pill */}
      <div className="flex min-w-0 max-w-[40vw] items-center gap-2 rounded-pill border-[1.5px] border-line-warm bg-surface px-3.5 py-1 sm:max-w-none">
        <span className="text-[11px] font-extrabold text-brand-500">TOPIK:</span>
        <span className="truncate text-[12.5px] font-extrabold text-ink">{moduleTitle}</span>
      </div>

      {/* Progress */}
      <div
        className="hidden items-center gap-3 rounded-pill bg-line-warm px-4 py-1.5 md:flex"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Kemajuan pengisian"
      >
        <div className="h-2 w-[140px] overflow-hidden rounded-pill bg-line-strong">
          <div
            className="h-full bg-teal-500 transition-[width] duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="text-[13px] font-bold text-ink-secondary">{progressPercent}% Selesai</span>
      </div>

      {/* Compact progress for mobile (full bar shows from md) */}
      <div className="order-last flex w-full items-center gap-2 md:hidden" aria-hidden="true">
        <div className="h-1.5 flex-1 overflow-hidden rounded-pill bg-line-warm">
          <div className="h-full bg-teal-500 transition-[width] duration-200" style={{ width: `${progressPercent}%` }} />
        </div>
        <span className="text-[11px] font-bold text-ink-secondary">{progressPercent}%</span>
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
        {/* Timer */}
        <div
          className="flex items-center gap-1.5 rounded-pill border-[1.5px] border-line-strong bg-surface px-2.5 py-1.5 text-[13px] font-extrabold tabular-nums text-ink sm:px-4 sm:text-sm"
          aria-label={`Waktu: ${formatTime(elapsed)}`}
          aria-live="off"
        >
          <Clock className="size-3.5 text-ink-secondary" aria-hidden="true" />
          <span>{formatTime(elapsed)}</span>
        </div>

        {/* Hints */}
        <button
          type="button"
          onClick={onHint}
          disabled={hintsRemaining <= 0}
          aria-label={`Petunjuk tersisa: ${hintsRemaining}`}
          className={cn(
            "flex items-center gap-1.5 rounded-pill bg-gold-500 px-2.5 py-1.5 text-[13px] font-extrabold text-ink-on-gold sm:px-4 sm:text-[13.5px]",
            "shadow-[0_3px_0_#D97706] transition-all duration-150 active:translate-y-[2px] active:shadow-[0_1px_0_#D97706]",
            "disabled:pointer-events-none disabled:opacity-50",
          )}
        >
          <Lightbulb className="size-3.5" aria-hidden="true" />
          <span>Petunjuk ({hintsRemaining})</span>
        </button>

        {/* Pause */}
        <IconButton
          label={paused ? "Lanjutkan permainan" : "Jeda permainan"}
          variant="outline"
          size="sm"
          onClick={onPause}
          className="shrink-0"
        >
          <Pause className="size-4" />
        </IconButton>
      </div>
    </header>
  );
}
