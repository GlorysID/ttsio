"use client";

import { useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { Layout, PlacedWord } from "@/lib/crossword/index";
import { cellKey, wordCoords } from "@/lib/crossword/index";
import { cn } from "@/lib/utils/cn";
import type { UseBoardReturn } from "./useBoard";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CrosswordBoardProps {
  layout: Layout;
  board: UseBoardReturn;
  /** Keys of words that were scored wrong (triggers shake + red). Key = `${number}-${direction}` */
  wrongWords?: Set<string>;
  /** Keys of words that are solved (green pulse). Key = `${number}-${direction}` */
  solvedWords?: Set<string>;
  className?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function wordKey(word: PlacedWord): string {
  return `${word.number}-${word.direction}`;
}

function isCellInWord(word: PlacedWord, row: number, col: number): boolean {
  return wordCoords(word).some((c) => c.row === row && c.col === col);
}

// ─── Component ────────────────────────────────────────────────────────────────

export function CrosswordBoard({
  layout,
  board,
  wrongWords = new Set(),
  solvedWords = new Set(),
  className,
}: CrosswordBoardProps) {
  const { values, activeCell, activeWord, selectCell, focusCell, setLetter, clearLetter, moveBy, toggleDirection } =
    board;

  // Keep a ref map of all input elements for imperative focus management.
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const getRef = useCallback(
    (key: string) => (el: HTMLInputElement | null) => {
      if (el) inputRefs.current.set(key, el);
      else inputRefs.current.delete(key);
    },
    [],
  );

  // Sync DOM focus to activeCell state.
  useEffect(() => {
    if (!activeCell) return;
    const key = cellKey(activeCell.row, activeCell.col);
    const input = inputRefs.current.get(key);
    if (input && document.activeElement !== input) {
      input.focus({ preventScroll: true });
      // The board scrolls inside its card; keep the active cell visible without moving the page.
      input.parentElement?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [activeCell]);

  // Build a set of filled-cell keys for O(1) lookup.
  const filledSet = new Set(layout.cells.map((c) => cellKey(c.row, c.col)));

  // Build a map of start-cell keys → number for rendering the clue number badge.
  const startNumbers = new Map<string, number>();
  for (const word of layout.words) {
    const key = cellKey(word.row, word.col);
    if (!startNumbers.has(key)) startNumbers.set(key, word.number);
  }

  function handleKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    row: number,
    col: number,
  ) {
    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        moveBy(0, 1);
        break;
      case "ArrowLeft":
        e.preventDefault();
        moveBy(0, -1);
        break;
      case "ArrowDown":
        e.preventDefault();
        moveBy(1, 0);
        break;
      case "ArrowUp":
        e.preventDefault();
        moveBy(-1, 0);
        break;
      case "Backspace":
        e.preventDefault();
        clearLetter(row, col);
        break;
      case "Delete":
        e.preventDefault();
        clearLetter(row, col);
        break;
      case "Tab": {
        e.preventDefault();
        // Tab shifts to the next word, Shift+Tab to the previous.
        const words = layout.words;
        const currentIdx = activeWord
          ? words.findIndex((w) => w === activeWord.word && w.direction === activeWord.direction)
          : -1;
        const next = e.shiftKey
          ? (currentIdx - 1 + words.length) % words.length
          : (currentIdx + 1) % words.length;
        const nextWord = words[next];
        if (nextWord) {
          board.selectWord(nextWord, nextWord.direction);
        }
        break;
      }
      case " ":
        e.preventDefault();
        toggleDirection();
        break;
      default:
        // Let the onChange handle printable characters.
        break;
    }
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement>,
    row: number,
    col: number,
  ) {
    // React synthetic input: grab the last character typed.
    const raw = e.target.value;
    const letter = raw.replace(/[^A-Za-z]/g, "").slice(-1).toUpperCase();
    if (letter) {
      setLetter(row, col, letter);
    }
    // Always reset the displayed value so it stays as a single-char controlled input.
    e.target.value = values[cellKey(row, col)] ?? "";
  }

  // ── Cell state classification ────────────────────────────────────────────

  function getCellState(row: number, col: number) {
    const isActive =
      activeCell?.row === row && activeCell?.col === col;

    const isInActiveWord =
      activeWord !== null && isCellInWord(activeWord.word, row, col);

    // Find all words this cell belongs to
    const cellWords = layout.words.filter((w) =>
      wordCoords(w).some((c) => c.row === row && c.col === col),
    );
    const isSolved = cellWords.some((w) => solvedWords.has(wordKey(w)));
    const isWrong = cellWords.some((w) => wrongWords.has(wordKey(w)));

    return { isActive, isInActiveWord, isSolved, isWrong };
  }

  // ── Render ───────────────────────────────────────────────────────────────

  // Responsive cell sizing using CSS custom properties set on the grid element.
  // The grid width tracks the container; cells use aspect-ratio to stay square.
  const cols = layout.width;
  const rows = layout.height;

  return (
    <div
      className={cn("w-full overflow-x-auto", className)}
      aria-label="Papan teka-teki silang"
    >
      {/* Responsive grid: fills container width, cells are always square.
          clamp(28px, calc(100% / cols), 52px) per axis, but simpler: we use
          a CSS grid with fractional columns and aspect-ratio on cells.         */}
      <div
        className="grid gap-[3px] sm:gap-1"
        style={{
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          // Cells never shrink below 32px (tap target); the card scrolls sideways instead.
          minWidth: cols * 32 + (cols - 1) * 4,
        }}
        role="grid"
        aria-label="Grid teka-teki silang"
      >
        {Array.from({ length: rows }, (_, row) =>
          Array.from({ length: cols }, (_, col) => {
            const key = cellKey(row, col);
            const filled = filledSet.has(key);
            const number = startNumbers.get(key);
            const value = values[key] ?? "";
            const { isActive, isInActiveWord, isSolved, isWrong } =
              getCellState(row, col);

            if (!filled) {
              return (
                <div
                  key={key}
                  role="gridcell"
                  aria-hidden="true"
                  className="aspect-square"
                />
              );
            }

            return (
              <motion.div
                key={key}
                role="gridcell"
                animate={
                  isWrong
                    ? {
                        x: [0, -4, 4, -4, 4, 0],
                        transition: { duration: 0.4, ease: "easeInOut" },
                      }
                    : isSolved && value
                      ? {
                          scale: [1, 1.08, 1],
                          transition: { duration: 0.35, ease: "easeOut" },
                        }
                      : {}
                }
                className={cn(
                  // Base tile: white card with subtle depth
                  "relative aspect-square rounded-[6px] sm:rounded-[8px]",
                  "border shadow-[0_3px_6px_rgba(0,0,0,0.12)]",
                  "transition-colors duration-100",
                  // States
                  isActive &&
                    "border-brand-500 bg-brand-100 shadow-[0_0_0_2px_var(--color-brand-500),0_3px_8px_rgba(240,93,56,0.25)] z-10",
                  isInActiveWord && !isActive &&
                    "border-2 border-brand-500 bg-brand-50",
                  isSolved && !isActive &&
                    "border-2 border-teal-500 bg-teal-50",
                  isWrong && !isActive &&
                    "border-danger-500 bg-danger-50",
                  !isActive && !isInActiveWord && !isSolved && !isWrong &&
                    "border-line-strong bg-surface",
                )}
                onClick={() => selectCell(row, col)}
              >
                {/* Clue number badge */}
                {number !== undefined && (
                  <span
                    aria-hidden="true"
                    className="absolute top-[2px] left-[3px] font-display text-[8px] sm:text-[9px] font-extrabold leading-none text-ink-secondary select-none"
                  >
                    {number}
                  </span>
                )}

                {/* Letter input */}
                <input
                  ref={getRef(key)}
                  type="text"
                  inputMode="text"
                  maxLength={2}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-label={`Baris ${row + 1} kolom ${col + 1}${number ? `, nomor ${number}` : ""}`}
                  value={value}
                  onFocus={() => focusCell(row, col)}
                  onChange={(e) => handleChange(e, row, col)}
                  onKeyDown={(e) => handleKeyDown(e, row, col)}
                  className={cn(
                    "absolute inset-0 w-full h-full bg-transparent border-none outline-none",
                    "text-center font-display font-extrabold uppercase",
                    "text-[clamp(13px,3.5cqi,22px)] sm:text-[clamp(14px,4cqi,24px)]",
                    "pt-2 sm:pt-3", // nudge letter down from number badge
                    "cursor-pointer select-none",
                    isSolved ? "text-teal-600" : isWrong ? "text-danger-600" : "text-ink",
                    // Caret hidden — visual selection is handled by the parent div
                    "caret-transparent",
                  )}
                />

                {/* Solved overlay flash */}
                <AnimatePresence>
                  {isSolved && (
                    <motion.div
                      key="solved-flash"
                      initial={{ opacity: 0.6 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 1.2, ease: "easeOut" }}
                      className="absolute inset-0 rounded-[6px] sm:rounded-[8px] bg-teal-500 pointer-events-none"
                    />
                  )}
                </AnimatePresence>
              </motion.div>
            );
          }),
        )}
      </div>
    </div>
  );
}
