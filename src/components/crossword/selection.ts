import type { Direction, Layout, PlacedWord } from "@/lib/crossword/index";
import { wordCoords } from "@/lib/crossword/index";

/**
 * Pure selection helpers for the play board.
 *
 * These were extracted from the `useBoard` hook so the click/focus semantics
 * are unit-testable without a DOM. The critical distinction is between:
 *
 *  - `resolveSelection` — pick the word at a cell, preferring a direction,
 *    flipping only when the preferred direction has no word there.
 *  - `cellSelect` (user CLICK) — toggles direction when the same cell is
 *    clicked again.
 *  - `cellFocus` (programmatic FOCUS sync) — never toggles.
 *
 * The focus path must NOT toggle: after a "menurun" clue is selected,
 * `activeCell` moves to the word's start cell, the board then focuses that
 * cell's input, and the input's `onFocus` used to call the same handler as
 * click — which flipped the freshly-chosen "down" word straight back to
 * "across". Splitting the two paths fixes that feedback loop.
 */

/** Return the word that starts at or contains (row, col) for the direction. */
export function wordAt(
  layout: Layout,
  row: number,
  col: number,
  direction: Direction,
): PlacedWord | null {
  const candidates = layout.words.filter((w) => {
    if (w.direction !== direction) return false;
    return wordCoords(w).some((c) => c.row === row && c.col === col);
  });
  if (candidates.length === 0) return null;
  // Prefer the one whose start is (row, col)
  return (
    candidates.find((w) => w.row === row && w.col === col) ?? candidates[0]!
  );
}

/** Find any word (either direction) containing (row, col), preferring one. */
export function anyWordAt(
  layout: Layout,
  row: number,
  col: number,
  preferDirection: Direction,
): PlacedWord | null {
  return (
    wordAt(layout, row, col, preferDirection) ??
    wordAt(layout, row, col, preferDirection === "across" ? "down" : "across")
  );
}

export function opposite(direction: Direction): Direction {
  return direction === "across" ? "down" : "across";
}

export interface Selection {
  word: PlacedWord | null;
  direction: Direction;
}

/** Pick a word at (row, col), preferring `preferDirection`, flipping if empty. */
export function resolveSelection(
  layout: Layout,
  row: number,
  col: number,
  preferDirection: Direction,
): Selection {
  const word = wordAt(layout, row, col, preferDirection);
  if (word) return { word, direction: preferDirection };
  const flipped = opposite(preferDirection);
  const flippedWord = wordAt(layout, row, col, flipped);
  return {
    word: flippedWord,
    direction: flippedWord ? flipped : preferDirection,
  };
}

export interface CellTarget {
  row: number;
  col: number;
}

/** Stable key for a word, shared with CrosswordBoard/CluePanel. */
export function wordKey(word: PlacedWord): string {
  return `${word.number}-${word.direction}`;
}

/**
 * User CLICK on a cell.
 *
 * Toggling direction requires an *intentional* second click. Two guard rails
 * prevent a deliberate clue selection from being silently overridden:
 *
 *  1. If a word is PINNED (the user just picked it from the clue panel) and
 *     the clicked cell is part of that pinned word, keep the pinned word —
 *     do NOT flip. This is the fix for "pilih soal menurun → balik ke
 *     mendatar": tapping a cell of the down word you just chose must keep it.
 *  2. Otherwise, if it's the already-active cell, toggle as before.
 *
 * Returns `{ selection, keepPinned }` where `keepPinned` tells the caller the
 * pin should survive (click stayed inside the pinned word).
 */
export function cellSelect(
  layout: Layout,
  row: number,
  col: number,
  active: { cell: CellTarget | null; direction: Direction; pinnedKey?: string | null },
): Selection & { cell: CellTarget; keepPinned: boolean } {
  const itIsActiveCell =
    active.cell?.row === row && active.cell?.col === col;

  // 1. Stay inside a pinned word when clicking one of its cells.
  //    A pinned word is one the user explicitly picked from the clue panel.
  //    Tapping any of its cells (including the cell that is already active)
  //    must keep that word selected — this is the fix for "pilih soal
  //    menurun lalu ketuk selnya → balik ke mendatar".
  if (active.pinnedKey) {
    const pinned = layout.words.find((w) => wordKey(w) === active.pinnedKey);
    if (
      pinned &&
      wordCoords(pinned).some((c) => c.row === row && c.col === col)
    ) {
      return {
        word: pinned,
        direction: pinned.direction,
        cell: { row, col },
        keepPinned: true,
      };
    }
  }

  if (itIsActiveCell) {
    const flipped = opposite(active.direction);
    const flippedWord = wordAt(layout, row, col, flipped);
    if (flippedWord) {
      return {
        word: flippedWord,
        direction: flipped,
        cell: { row, col },
        keepPinned: false,
      };
    }
  }

  const sel = resolveSelection(layout, row, col, active.direction);
  return {
    word: sel.word,
    direction: sel.direction,
    cell: { row, col },
    keepPinned: false,
  };
}

/**
 * Programmatic FOCUS sync. Re-asserts the active cell WITHOUT toggling.
 * If the cell is already active, returns `null` (meaning "no state change")
 * so the caller can avoid a redundant update.
 */
export function cellFocus(
  layout: Layout,
  row: number,
  col: number,
  active: { cell: CellTarget | null; direction: Direction },
): (Selection & { cell: CellTarget }) | null {
  if (active.cell?.row === row && active.cell?.col === col) return null;
  const sel = resolveSelection(layout, row, col, active.direction);
  return { word: sel.word, direction: sel.direction, cell: { row, col } };
}
