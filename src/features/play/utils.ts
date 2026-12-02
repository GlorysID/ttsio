/**
 * Client-side utility: reconstruct word-level answers from the board's cell
 * `values` map (keyed `"${row},${col}"`) before calling the `submitAttempt`
 * server action.
 *
 * The server action accepts `Record<wordId, typedAnswer>` — word-level strings,
 * NOT raw cell maps — so this helper bridges the gap.
 *
 * Usage in RealPlayScreen:
 *   const wordAnswers = extractAllWordAnswers(words, board.values);
 *   await submitAttempt(attemptId, wordAnswers);
 *
 * This file also exposes `toClientLayout`, the single chokepoint that strips
 * every solution letter before a layout crosses the server → client boundary.
 */

import { normalizeAnswer, wordCoords } from "@/lib/crossword/index";
import { calculateStreak, todayWIB, xpGain } from "@/lib/dates";
import { type Cell, type Layout, type PlacedWord } from "@/lib/crossword/index";

/* -------------------------------------------------------------------------- *
 * Hint target selection (BUG 1 — hint letter landed in the wrong cell)
 *
 * `useHint` (server) picks the FIRST position that is empty OR wrong, and the
 * client must place the revealed letter at EXACTLY that position. Previously
 * the server returned only the letter and the client dropped it into the first
 * EMPTY cell, so a wrong-but-filled earlier cell pushed the hint one (or more)
 * cells too far right → the word could never be completed.
 *
 * Both sides now agree on the index via this single helper. It is pure and has
 * no server-only imports, so it is safe to import from either boundary.
 * -------------------------------------------------------------------------- */

/**
 * Index of the first letter that must be revealed for this word, or `-1` when
 * the word is already fully correct (nothing left to hint at).
 *
 * A position "needs a hint" when it is empty or holds a letter that does not
 * match the answer. Trailing pads in `typed` (extra/missing entries) are
 * handled defensively.
 */
export function hintTargetIndex(
  typed: readonly string[],
  answer: string,
): number {
  for (let i = 0; i < answer.length; i++) {
    const t = (typed[i] ?? "").toUpperCase();
    if (!t || t !== answer[i]) return i;
  }
  return -1;
}

/* -------------------------------------------------------------------------- *
 * Per-word correctness (BUG 6 — correct words flashed red on an imperfect score)
 * -------------------------------------------------------------------------- */

/** Per-word correctness entry returned to the client (id + boolean ONLY). */
export interface WordResult {
  wordId: string;
  correct: boolean;
}

/**
 * Score a submission word-by-word on the SERVER and return only
 * `{ wordId, correct }` pairs — never the answers, never the typed text.
 * Keying on the DB `word.id` also keeps the mapping exact even if two words
 * shared a grid number.
 */
export function scoreWords(
  words: readonly { id: string; answer: string }[],
  submitted: Record<string, string>,
): WordResult[] {
  return words.map((w) => ({
    wordId: w.id,
    correct: normalizeAnswer(submitted[w.id] ?? "") === normalizeAnswer(w.answer),
  }));
}

/** A module counts as completed when the best score reaches its KKM. */
export function isPassed(bestScore: number | null, kkm: number): boolean {
  return bestScore !== null && bestScore >= kkm;
}

/** True when this attempt passes and the student had no earlier passing attempt on the module. */
export async function isFirstPass(
  tx: { attempt: { count(args: { where: object }): Promise<number> } },
  userId: string,
  moduleId: string,
  attemptId: string,
  score: number,
  kkm: number,
): Promise<boolean> {
  if (!isPassed(score, kkm)) return false;
  const earlier = await tx.attempt.count({
    where: { userId, moduleId, status: "COMPLETED", score: { gte: kkm }, id: { not: attemptId } },
  });
  return earlier === 0;
}

/**
 * XP and streak move only on the first pass of a module. Otherwise 0 XP and the
 * streak (and `lastPlayedDate`, which the streak math reads) stay as they were.
 */
export function attemptProgress(
  firstPass: boolean,
  prev: { lastPlayedDate: string | null; currentStreak: number; bestStreak: number } | null,
  play: { correctWords: number; totalWords: number; durationSec: number; hintsUsed: number },
) {
  const { lastPlayedDate = null, currentStreak = 0, bestStreak = 0 } = prev ?? {};
  if (!firstPass) return { xp: 0, currentStreak, bestStreak, lastPlayedDate };
  const next = calculateStreak(lastPlayedDate, currentStreak, bestStreak);
  const xp = xpGain(play.correctWords, play.totalWords, play.durationSec, play.hintsUsed, next.currentStreak);
  return { xp, ...next, lastPlayedDate: todayWIB() };
}

/** A challenge bonus needs a real pass: score at or above `kkm`, and never a zero score. */
export function challengeRewardEarned(score: number, kkm: number): boolean {
  return score > 0 && score >= kkm;
}

/** Minimal word descriptor needed to reconstruct an answer from the grid. */
export interface WordMeta {
  id: string;
  row: number;
  col: number;
  direction: string; // "across" | "down" (lowercase, as stored in Layout)
  answer: string;    // only length is used; content stays server-side
}

/**
 * Given the full list of words and the board's current cell values, return a
 * `Record<wordId, typedAnswer>` ready for `submitAttempt`.
 *
 * Missing cells default to empty string ""; the server normalises before
 * comparing so partially-filled words will simply be scored incorrect.
 */
export function extractAllWordAnswers(
  words: WordMeta[],
  cellValues: Record<string, string>,
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const word of words) {
    // wordCoords needs a PlacedWord shape; direction must be lowercase.
    const placedWordLike = {
      row: word.row,
      col: word.col,
      direction: word.direction.toLowerCase() as "across" | "down",
      answer: word.answer,
      display: word.answer,
      number: 0,
    };

    const letters = wordCoords(placedWordLike).map(
      ({ row, col }) => cellValues[`${row},${col}`] ?? "",
    );

    result[word.id] = letters.join("");
  }

  return result;
}

/* -------------------------------------------------------------------------- *
 * Server → client layout sanitisation (answers must NEVER cross the boundary)
 * -------------------------------------------------------------------------- */

/**
 * A layout safe to serialise into the RSC payload / client bundle.
 *
 * `cells[].letter` is dropped entirely (the board must start empty) and every
 * `words[].answer` is replaced with a placeholder of the SAME length, because
 * the client geometry helpers (`wordCoords`) only need the answer *length* to
 * walk a word's coordinates — never its content.
 *
 * `words[].display` is also dropped: it is the human form of the answer
 * (e.g. "Kuala Lumpur") and leaks the solution just as plainly as `answer`.
 * No client component reads it (the CluePanel renders `clue`), so it is not
 * needed for rendering.
 */
export interface ClientLayout {
  width: number;
  height: number;
  /** Positions only — no `letter`. */
  cells: Pick<Cell, "row" | "col">[];
  /** Placement + number + clue ONLY; `answer` is length-only, no `display`. */
  words: (Pick<
    PlacedWord,
    "row" | "col" | "direction" | "number" | "clue"
  > & { answer: string })[];
}

/** Empty-but-correctly-sized answer placeholder (`"X".repeat(length)`). */
function placeholderWord(answerLength: number): string {
  return "X".repeat(Math.max(1, answerLength));
}

/**
 * Strip every solution letter from a parsed `Module.layoutJson` before it is
 * returned to the browser.
 *
 * ⚠️  SECURITY INVARIANT: this is the ONLY approved way to hand a layout to the
 * client. The raw layout contains `words[].answer`, `words[].display` and
 * `cells[].letter`, i.e. the complete answer key. Leaking any of them voids all
 * scoring/leaderboard integrity.
 *
 * What survives (exactly what the board/clue panel needs to render + number):
 *   - `width` / `height`                             (grid size)
 *   - `cells[].row` / `cells[].col`                  (filled-cell positions)
 *   - `words[].row/col/direction/number/clue`        (placement + clue text)
 *   - `words[].answer` → `"X".repeat(length)`         (length ONLY, no letters)
 */
export function toClientLayout(layout: Layout): ClientLayout {
  return {
    width: layout.width,
    height: layout.height,
    cells: layout.cells.map(({ row, col }) => ({ row, col })),
    words: layout.words.map((word) => ({
      row: word.row,
      col: word.col,
      direction: word.direction,
      number: word.number,
      clue: word.clue,
      answer: placeholderWord(word.answer.length),
    })),
  };
}
