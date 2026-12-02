"use client";

import { useCallback, useMemo, useState } from "react";
import type { Layout, PlacedWord } from "@/lib/crossword/index";
import { cellKey, wordCoords } from "@/lib/crossword/index";
import { anyWordAt, cellFocus, cellSelect, wordAt, wordKey } from "./selection";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Direction = "across" | "down";

/** Map from "row,col" to the single typed letter (or empty string). */
export type CellValues = Record<string, string>;

/** Which word + direction the player is currently inside. */
export interface ActiveWord {
  word: PlacedWord;
  direction: Direction;
}

export interface BoardState {
  values: CellValues;
  activeCell: { row: number; col: number } | null;
  activeWord: ActiveWord | null;
  direction: Direction;
}

export interface BoardActions {
  setLetter: (row: number, col: number, letter: string) => void;
  clearLetter: (row: number, col: number) => void;
  moveBy: (dRow: number, dCol: number) => void;
  /**
   * User CLICK on a cell. Clicking the already-active cell toggles direction.
   * Use `focusCell` for programmatic focus sync (never toggles).
   */
  selectCell: (row: number, col: number) => void;
  /**
   * Programmatic focus sync (e.g. the board focusing the active input after a
   * clue was selected). Idempotent: re-asserts the active cell WITHOUT toggling
   * direction, so it can't fight a deliberate clue/Word selection.
   */
  focusCell: (row: number, col: number) => void;
  selectWord: (word: PlacedWord, direction: Direction) => void;
  toggleDirection: () => void;
}

export interface BoardDerived {
  /** All letter values for a given word, in order. Empty string for unfilled. */
  wordValues: (word: PlacedWord) => string[];
  /** True when every cell of the word has been filled. */
  isWordFilled: (word: PlacedWord) => boolean;
}

export type UseBoardReturn = BoardState & BoardActions & BoardDerived;

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Build a set of all filled cell keys from the layout. */
function buildFilledSet(layout: Layout): Set<string> {
  const set = new Set<string>();
  for (const cell of layout.cells) {
    set.add(cellKey(cell.row, cell.col));
  }
  return set;
}

/**
 * Given a current cell and direction, step to the next cell within the
 * active word. Advances forward on typing, backward on backspace.
 */
function stepWithinWord(
  word: PlacedWord,
  currentRow: number,
  currentCol: number,
  delta: 1 | -1,
): { row: number; col: number } | null {
  const coords = wordCoords(word);
  const idx = coords.findIndex(
    (c) => c.row === currentRow && c.col === currentCol,
  );
  if (idx === -1) return null;
  const next = coords[idx + delta];
  return next ?? null;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useBoard(layout: Layout): UseBoardReturn {
  const filledSet = useMemo(() => buildFilledSet(layout), [layout]);

  const [values, setValues] = useState<CellValues>({});
  const [activeCell, setActiveCell] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [activeWord, setActiveWord] = useState<ActiveWord | null>(null);
  const [direction, setDirection] = useState<Direction>("across");
  // Key (`${number}-${direction}`) of a word the user explicitly chose from the
  // clue panel. While set, clicking a cell inside that word keeps it instead of
  // flipping direction — fixes "pilih soal menurun → balik ke mendatar".
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);

  // ── Exposed actions ────────────────────────────────────────────────────────

  // Apply a resolved selection to state.
  const applySelection = useCallback(
    (
      sel: {
        word: PlacedWord | null;
        direction: Direction;
        cell: { row: number; col: number };
      },
      keepPinned = false,
    ) => {
      setActiveCell(sel.cell);
      setDirection(sel.direction);
      setActiveWord(
        sel.word ? { word: sel.word, direction: sel.direction } : null,
      );
      if (!keepPinned) setPinnedKey(null);
    },
    [],
  );

  const selectCell = useCallback(
    (row: number, col: number) => {
      if (!filledSet.has(cellKey(row, col))) return;
      const result = cellSelect(layout, row, col, {
        cell: activeCell,
        direction,
        pinnedKey,
      });
      if (result.word) setPinnedKey(result.keepPinned ? wordKey(result.word) : null);
      applySelection(result, result.keepPinned);
    },
    [activeCell, direction, pinnedKey, filledSet, layout, applySelection],
  );

  // Focus sync — re-asserts the active cell WITHOUT toggling. This exists so
  // the board's `onFocus` handler (fired when the active input is focused
  // programmatically after a clue selection) cannot flip a freshly-selected
  // "down" word back to "across". Returns `null` when already active.
  const focusCell = useCallback(
    (row: number, col: number) => {
      if (!filledSet.has(cellKey(row, col))) return;
      // Never disturb an explicit clue selection.
      if (pinnedKey) {
        const pinned = layout.words.find((w) => wordKey(w) === pinnedKey);
        if (
          pinned &&
          wordCoords(pinned).some((c) => c.row === row && c.col === col)
        ) {
          return;
        }
      }
      const sel = cellFocus(layout, row, col, {
        cell: activeCell,
        direction,
      });
      if (sel) applySelection(sel);
    },
    [activeCell, direction, pinnedKey, filledSet, layout, applySelection],
  );

  const selectWord = useCallback(
    (word: PlacedWord, dir: Direction) => {
      setActiveWord({ word, direction: dir });
      setDirection(dir);
      setActiveCell({ row: word.row, col: word.col });
      // Pin: a deliberate clue selection must survive follow-up cell clicks.
      setPinnedKey(wordKey(word));
    },
    [],
  );

  const toggleDirection = useCallback(() => {
    if (!activeCell) return;
    const flipped: Direction = direction === "across" ? "down" : "across";
    const word = wordAt(layout, activeCell.row, activeCell.col, flipped);
    if (!word) return;
    setDirection(flipped);
    setActiveWord({ word, direction: flipped });
    setPinnedKey(wordKey(word));
  }, [activeCell, direction, layout]);

  const setLetter = useCallback(
    (row: number, col: number, letter: string) => {
      const upper = letter.toUpperCase().replace(/[^A-Z]/g, "");
      if (!upper) return;

      setValues((prev) => ({
        ...prev,
        [cellKey(row, col)]: upper.slice(0, 1),
      }));

      // Advance to next cell in the word
      if (activeWord) {
        const next = stepWithinWord(activeWord.word, row, col, 1);
        if (next) {
          setActiveCell(next);
        }
      }
    },
    [activeWord],
  );

  const clearLetter = useCallback(
    (row: number, col: number) => {
      const key = cellKey(row, col);
      const alreadyEmpty = !values[key];

      if (alreadyEmpty && activeWord) {
        // Step back within the word and clear that cell too
        const prev = stepWithinWord(activeWord.word, row, col, -1);
        if (prev) {
          setActiveCell(prev);
          setValues((v) => {
            const next = { ...v };
            delete next[cellKey(prev.row, prev.col)];
            return next;
          });
          return;
        }
      }

      setValues((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    [activeWord, values],
  );

  const moveBy = useCallback(
    (dRow: number, dCol: number) => {
      if (!activeCell) return;
      let { row, col } = activeCell;

      // Determine new direction from the delta
      const newDir: Direction = dCol !== 0 ? "across" : "down";

      // Step until we land on a filled cell (skip empties)
      for (let i = 0; i < 20; i++) {
        row += dRow;
        col += dCol;
        if (row < 0 || col < 0 || row >= layout.height || col >= layout.width)
          return;
        const key = cellKey(row, col);
        if (filledSet.has(key)) {
          const word = wordAt(layout, row, col, newDir);
          const finalWord =
            word ?? anyWordAt(layout, row, col, newDir);
          setActiveCell({ row, col });
          if (finalWord) {
            const finalDir = finalWord.direction;
            setDirection(finalDir);
            setActiveWord({ word: finalWord, direction: finalDir });
          }
          // Arrow keys leave the pinned word — drop the pin.
          setPinnedKey(null);
          return;
        }
      }
    },
    [activeCell, filledSet, layout],
  );

  // ── Derived ────────────────────────────────────────────────────────────────

  const wordValues = useCallback(
    (word: PlacedWord): string[] => {
      return wordCoords(word).map((c) => values[cellKey(c.row, c.col)] ?? "");
    },
    [values],
  );

  const isWordFilled = useCallback(
    (word: PlacedWord): boolean => {
      return wordCoords(word).every((c) => !!values[cellKey(c.row, c.col)]);
    },
    [values],
  );

  return {
    values,
    activeCell,
    activeWord,
    direction,
    setLetter,
    clearLetter,
    moveBy,
    selectCell,
    focusCell,
    selectWord,
    toggleDirection,
    wordValues,
    isWordFilled,
  };
}
