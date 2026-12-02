"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { startAttempt } from "@/features/play/actions";
import type { StartAttemptResult, ClientWord } from "@/features/play/actions";
import { RealPlayScreen } from "@/components/crossword/RealPlayScreen";
import type { Layout } from "@/lib/crossword/index";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StartAttemptGateProps {
  /** Module to play. Access already verified server-side by the page. */
  moduleId: string;
  /** Pre-fetched metadata so we can show the title during the loading state. */
  moduleTitle: string;
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function PlaySkeleton({ moduleTitle }: { moduleTitle: string }) {
  return (
    <div
      className="flex min-h-dvh flex-col bg-page"
      aria-busy="true"
      aria-live="polite"
    >
      {/* Topbar stand-in */}
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <span className="truncate font-display text-sm font-extrabold text-ink">
          {moduleTitle}
        </span>
        <div className="flex items-center gap-2">
          <Skeleton width={72} height={20} className="rounded-pill" />
          <Skeleton width={72} height={20} className="rounded-pill" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6 lg:flex-row lg:items-start lg:gap-6">
        {/* Board stand-in */}
        <div className="flex w-full flex-col items-center lg:flex-1">
          <div
            className={cn(
              "w-full max-w-[540px] rounded-lg p-3 sm:p-4",
              "bg-board shadow-[inset_0_4px_12px_rgba(0,0,0,0.18),0_16px_36px_rgba(0,0,0,0.14)]",
            )}
          >
            <Skeleton height={320} className="w-full rounded-xl opacity-40" />
          </div>
          <div className="mt-4 flex w-full max-w-[540px] justify-end">
            <Skeleton width={200} height={40} className="rounded-pill" />
          </div>
        </div>

        {/* Clue panel stand-in */}
        <div className="w-full space-y-3 lg:w-72 xl:w-80">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} height={44} className="w-full rounded-xl" />
          ))}
        </div>
      </div>

      <span className="sr-only">Menyiapkan papan permainan…</span>
    </div>
  );
}

// ─── Error panel ──────────────────────────────────────────────────────────────

function PlayError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-page px-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-danger-50 text-danger-500">
        <AlertTriangle className="size-7" aria-hidden="true" />
      </span>
      <div>
        <h1 className="font-display text-lg font-extrabold text-ink">
          Gagal memulai permainan
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Terjadi kesalahan saat menyiapkan papan. Coba lagi ya.
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="primary" size="md" onClick={onRetry}>
          Coba Lagi
        </Button>
        <Link
          href="/beranda"
          className="inline-flex items-center rounded-pill border border-line px-4 py-2 text-sm font-bold text-ink-secondary transition-colors hover:bg-surface-2"
        >
          Kembali
        </Link>
      </div>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Off-render attempt bootstrap (BUG 5).
 *
 * The page used to call the `startAttempt` SERVER ACTION during RSC render,
 * creating a fresh `Attempt` on EVERY render/prefetch and leaking orphan
 * `IN_PROGRESS` rows. This gate instead:
 *
 *   1. Renders immediately (skeleton) with zero mutations.
 *   2. On mount — guarded by a ref so a rapid remount/re-prefetch cannot spam
 *      attempts — calls `startAttempt` exactly once.
 *   3. Once the attempt id arrives, renders `RealPlayScreen` keyed on it.
 *
 * BUG 3: the guard is reset whenever `moduleId` changes, so navigating between
 * two modules (same gate instance) starts a fresh attempt for the new module
 * instead of keeping the previous module's board.
 *
 * Because the play subtree is keyed by `attemptId`, a new attempt fully
 * remounts it → `useBoard` re-initialises, typed letters / solved / wrong sets
 * reset, hints refill (BUG 4's "Ulangi" path routes through here).
 */
export function StartAttemptGate({
  moduleId,
  moduleTitle,
}: StartAttemptGateProps) {
  const [attempt, setAttempt] = useState<StartAttemptResult | null>(null);
  const [error, setError] = useState(false);

  // Guard: ensure at most one attempt-creation request is in flight per module.
  const startedRef = useRef(false);

  // BUG 4: synchronous in-flight latch shared by `begin` / `restart`.
  const inFlightRef = useRef(false);

  const begin = useCallback(async () => {
    // BUG 4 FIX: ignore concurrent calls (double-click on "Coba Lagi" /
    // "Ulangi") so we never create two attempts and orphan one.
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setError(false);
    try {
      const result = await startAttempt(moduleId);
      // Discard the result if the module changed while this was in flight
      // (BUG 3) — we must never render module A's board under URL B.
      if (!startedRef.current) return;
      setAttempt(result);
    } catch (err) {
      console.error("startAttempt failed:", err);
      if (!startedRef.current) return;
      setError(true);
    } finally {
      inFlightRef.current = false;
    }
  }, [moduleId]);

  // BUG 3 FIX: reset the one-shot guard and drop any stale attempt WHENEVER the
  // module changes. Navigation `/main/A` → `/main/B` reconciles the SAME gate
  // instance, so without this the `startedRef` guard stayed `true`, the start
  // effect was skipped, and module A's attempt/board rendered under URL B.
  // This effect MUST run BEFORE the start effect below (declaration order =
  // execution order), so the guard is reset before the start effect inspects it.
  useEffect(() => {
    startedRef.current = false;
    setAttempt(null);
    setError(false);
  }, [moduleId]);

  useEffect(() => {
    // Re-arms on every module change: the reset effect above has already
    // cleared `startedRef`, so the new module starts EXACTLY once.
    if (startedRef.current) return;
    startedRef.current = true;
    void begin();
  }, [begin]);

  // "Ulangi": request a brand-new attempt for the SAME module. `begin` runs
  // again (the in-flight latch still protects against double-clicks); the new
  // `attemptId` changes the `RealPlayScreen` key, forcing a full board remount
  // with empty letters and full hints.
  const restart = useCallback(() => {
    setAttempt(null);
    void begin();
  }, [begin]);

  if (error) return <PlayError onRetry={restart} />;
  if (!attempt) return <PlaySkeleton moduleTitle={moduleTitle} />;

  return (
    <RealPlayScreen
      key={attempt.attemptId}
      layout={attempt.layout as unknown as Layout}
      words={attempt.words as ClientWord[]}
      attemptId={attempt.attemptId}
      moduleTitle={attempt.moduleTitle}
      initialHints={attempt.hintsRemaining}
      onRequestRestart={restart}
    />
  );
}
