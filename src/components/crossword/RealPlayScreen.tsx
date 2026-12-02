"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Layout } from "@/lib/crossword/index";
import { wordCoords } from "@/lib/crossword/index";
import { useBoard } from "@/components/crossword/useBoard";
import { CrosswordBoard } from "@/components/crossword/CrosswordBoard";
import { CluePanel } from "@/components/crossword/CluePanel";
import { GameTopbar } from "@/components/crossword/GameTopbar";
import { VictoryModal } from "@/components/crossword/VictoryModal";
import type { VictoryResult } from "@/components/crossword/VictoryModal";
import { Button } from "@/components/ui/Button";
import { motion } from "motion/react";
import { cn } from "@/lib/utils/cn";
import {
  useHint as requestHint,
  submitAttempt,
  abandonAttempt,
} from "@/features/play/actions";
import type { ClientWord } from "@/features/play/actions";
import { unwrap } from "@/lib/action-result";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RealPlayScreenProps {
  /** Parsed layoutJson — comes from the RSC page via startAttempt. */
  layout: Layout;
  /** DB words (no answers). */
  words: ClientWord[];
  attemptId: string;
  moduleTitle: string;
  initialHints: number;
  /**
   * Request a fresh attempt (new attemptId → full remount with an empty board).
   * Provided by `StartAttemptGate`; when omitted, "Ulangi" falls back to an
   * in-place `router.refresh()`.
   */
  onRequestRestart?: () => void;
}

// Re-export so the RSC page can re-use the type without a deep import.
export type { StartAttemptResult } from "@/features/play/actions";

// ─── Helper ──────────────────────────────────────────────────────────────────

/**
 * Reconstruct word-level answers from the board's cell values map.
 * Keys in `cellValues` are `"${row},${col}"`.
 * Returns Record<wordId, typedAnswer>.
 */
function buildWordAnswers(
  words: ClientWord[],
  cellValues: Record<string, string>,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const word of words) {
    const placedLike = {
      row: word.row,
      col: word.col,
      direction: word.direction.toLowerCase() as "across" | "down",
      // answer length drives wordCoords — fill with placeholder chars
      answer: "X".repeat(word.length),
      display: "",
      number: word.number,
    };
    const letters = wordCoords(placedLike).map(
      ({ row, col }) => cellValues[`${row},${col}`] ?? "",
    );
    result[word.id] = letters.join("");
  }
  return result;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function RealPlayScreen({
  layout,
  words,
  attemptId,
  moduleTitle,
  initialHints,
  onRequestRestart,
}: RealPlayScreenProps) {
  const router = useRouter();
  const board = useBoard(layout);

  const [hints, setHints] = useState(initialHints);
  const [paused, setPaused] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Solved/wrong word sets keyed by `${number}-${direction}` for CrosswordBoard.
  const [solvedWords, setSolvedWords] = useState<Set<string>>(new Set());
  const [wrongWords, setWrongWords] = useState<Set<string>>(new Set());

  const [victoryOpen, setVictoryOpen] = useState(false);
  const [victoryResult, setVictoryResult] = useState<VictoryResult | null>(null);

  // Inline submit error (BUG 5) — Bahasa Indonesia copy shown near the button.
  const [submitError, setSubmitError] = useState<string | null>(null);

  // BUG 4: synchronous in-flight latch. The `submitting` STATE guard is async
  // (React batches the update), so a fast double-click could slip a second
  // submit through and inflate `UserStats.modulesCompleted`. This ref is set
  // before the first `await`, so it blocks re-entry immediately.
  const submitInFlight = useRef(false);

  // ── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = useCallback(async () => {
    if (submitInFlight.current) return;
    // Attempt already graded: re-show the result instead of a failing re-submit.
    if (victoryResult) {
      setVictoryOpen(true);
      return;
    }
    submitInFlight.current = true;
    setSubmitting(true);
    setSubmitError(null); // clear any previous failure on retry

    try {
      const wordAnswers = buildWordAnswers(words, board.values);
      const res = await submitAttempt(attemptId, wordAnswers);
      if ("ok" in res && res.ok === false) {
        setSubmitError(res.error);
        return;
      }
      const result = unwrap(res);

      // BUG 6 FIX: colour words from the server's per-word correctness map
      // (words of the player's OWN submission only — no answers leak). We
      // resolve `layout.words` (which carries `number`/`direction`, the keys
      // CrosswordBoard/CluePanel use) through the exact `wordId` the server
      // reported, so duplicate clue numbers cannot mis-map a result.
      let feedbackWords = words;
      if (layout.words.length === words.length) {
        const metaByNumberDir = new Map(
          words.map((w) => [
            `${w.number}-${w.direction.toLowerCase()}`,
            w,
          ]),
        );
        const resolved: ClientWord[] = [];
        for (const lw of layout.words) {
          const meta = metaByNumberDir.get(`${lw.number}-${lw.direction.toLowerCase()}`);
          if (meta) resolved.push(meta);
        }
        if (resolved.length === layout.words.length) feedbackWords = resolved;
      }

      const correctById = new Map(
        result.wordResults.map((r) => [r.wordId, r.correct]),
      );
      const newSolved = new Set<string>();
      const newWrong = new Set<string>();

      for (const word of feedbackWords) {
        const dir = word.direction.toLowerCase();
        const key = `${word.number}-${dir}`;
        if (correctById.get(word.id) === true) {
          newSolved.add(key);
        } else {
          // Only flag words the player actually attempted — an untouched
          // empty word is not "wrong", it is simply unsolved.
          const typed = buildWordAnswers([word], board.values)[word.id] ?? "";
          if (typed.length > 0) newWrong.add(key);
        }
      }

      setSolvedWords(newSolved);
      setWrongWords(newWrong);

      setVictoryResult({
        scorePercent: result.scorePercent,
        xpEarned: result.xpEarned,
        timeSeconds: result.durationSec,
        wordsSolved: result.correctWords,
        totalWords: result.totalWords,
        streak: result.streak,
        passed: result.passed,
        firstPass: result.firstPass,
      });
      setVictoryOpen(true);
    } catch (err) {
      console.error("submitAttempt failed:", err);
      // BUG 5 FIX: surface the failure so the player knows and can retry.
      setSubmitError(
        "Gagal mengirim jawaban. Periksa koneksimu lalu coba lagi ya.",
      );
    } finally {
      submitInFlight.current = false;
      setSubmitting(false);
    }
  }, [attemptId, board.values, layout.words, words, victoryResult]);

  // ── Hint ──────────────────────────────────────────────────────────────────

  const handleHint = useCallback(async () => {
    if (hints <= 0 || !board.activeWord) return;

    const activeW = board.activeWord.word;

    // Find the matching ClientWord by position + direction.
    const dir = activeW.direction.toLowerCase();
    const dbWord = words.find(
      (w) =>
        w.row === activeW.row &&
        w.col === activeW.col &&
        w.direction.toLowerCase() === dir,
    );
    if (!dbWord) return;

    // Collect current letters for this word from the board.
    const currentLetters = wordCoords({
      ...activeW,
      answer: "X".repeat(dbWord.length),
    }).map(({ row, col }) => board.values[`${row},${col}`] ?? "");

    try {
      setSubmitError(null);
      const res = await requestHint(attemptId, dbWord.id, currentLetters);
      if ("ok" in res) {
        setSubmitError(res.error);
        return;
      }
      const result = res;
      if (result.letter) {
        // BUG 1 FIX: place the revealed letter at EXACTLY the index the server
        // chose (same `hintTargetIndex` order as `currentLetters` above), not
        // at the first empty cell — those diverge whenever an earlier cell
        // holds a wrong (non-empty) letter.
        const coords = wordCoords({
          ...activeW,
          answer: "X".repeat(dbWord.length),
        });
        const idx = result.index;
        if (idx !== null && idx >= 0 && idx < coords.length) {
          const { row, col } = coords[idx]!;
          board.setLetter(row, col, result.letter);
        } else {
          // Defensive fallback: out-of-range index → first empty cell.
          for (let i = 0; i < coords.length; i++) {
            const { row, col } = coords[i]!;
            if (!board.values[`${row},${col}`]) {
              board.setLetter(row, col, result.letter);
              break;
            }
          }
        }
        setHints(result.hintsRemaining);
      }
    } catch (err) {
      console.error("useHint failed:", err);
    }
  }, [attemptId, board, hints, words]);

  // ── Exit / abandon ────────────────────────────────────────────────────────

  const handleExit = useCallback(async () => {
    try {
      await abandonAttempt(attemptId);
    } catch {
      // Best-effort — navigate regardless.
    }
    router.push("/beranda");
  }, [attemptId, router]);

  // ── Render ────────────────────────────────────────────────────────────────

  const progressPercent = layout.cells.length
    ? Math.round(
        (layout.cells.filter((c) => board.values[`${c.row},${c.col}`]).length /
          layout.cells.length) *
          100,
      )
    : 0;

  return (
    <div className="flex min-h-dvh flex-col bg-board-light">
      <GameTopbar
        moduleTitle={moduleTitle}
        progressPercent={progressPercent}
        hintsRemaining={hints}
        paused={paused}
        onHint={handleHint}
        onPause={() => setPaused((p) => !p)}
        onExit={handleExit}
      />

      <div className="flex flex-1 flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6 mx-auto w-full max-w-[1280px] lg:flex-row lg:items-stretch lg:gap-9 lg:px-12 lg:py-8">
        {/* Board */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full flex-col items-center lg:flex-1"
        >
          <div
            className={cn(
              "w-full max-w-[560px] rounded-lg p-3 sm:p-6",
              "bg-board shadow-[inset_0_4px_12px_rgba(0,0,0,0.18),0_16px_36px_rgba(0,0,0,0.14)]",
            )}
            aria-label="Papan teka-teki silang"
          >
            <CrosswordBoard
              layout={layout}
              board={board}
              wrongWords={wrongWords}
              solvedWords={solvedWords}
            />
          </div>

          <div className="mt-4 flex w-full max-w-[540px] flex-col items-stretch gap-2">
            {submitError && (
              <p
                role="alert"
                className="rounded-xl border border-danger-500/30 bg-danger-50 px-3 py-2 text-sm font-semibold text-danger-500"
              >
                {submitError}
              </p>
            )}
            <div className="flex justify-center">
              <Button
                variant="primary"
                size="lg"
                loading={submitting}
                onClick={handleSubmit}
                className="flex-1 sm:flex-none sm:px-12"
              >
                Periksa Jawaban
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Clue panel */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="w-full lg:w-[360px] lg:shrink-0 lg:sticky lg:top-[72px] lg:self-start"
        >
          <CluePanel
            words={layout.words}
            board={board}
            solvedWords={solvedWords}
            className="max-h-[40vh] min-h-[180px] lg:max-h-[calc(100dvh-120px)]"
          />
        </motion.div>
      </div>

      {/* Victory modal */}
      {victoryResult && (
        <VictoryModal
          open={victoryOpen}
          result={victoryResult}
          moduleTitle={moduleTitle}
          onContinue={() => {
            setVictoryOpen(false);
            router.push("/beranda");
          }}
          onRetry={() => {
            setVictoryOpen(false);
            // BUG 4 FIX: "Ulangi" must fully reset the board. Bumping to a new
            // attempt (via the gate) remounts this whole subtree keyed on
            // `attemptId`, so `useBoard` re-initialises (empty letters, no
            // solved/wrong words) and hints refill. `router.refresh()`
            // alone left the old client state intact.
            if (onRequestRestart) {
              onRequestRestart();
            } else {
              router.refresh();
            }
          }}
          onClose={() => setVictoryOpen(false)}
        />
      )}
    </div>
  );
}
