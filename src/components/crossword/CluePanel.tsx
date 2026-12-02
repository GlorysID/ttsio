"use client";

import { useEffect, useRef } from "react";
import type { PlacedWord } from "@/lib/crossword/index";
import { cn } from "@/lib/utils/cn";
import { CheckCircle2 } from "lucide-react";
import type { UseBoardReturn } from "./useBoard";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CluePanelProps {
  words: PlacedWord[];
  board: UseBoardReturn;
  solvedWords?: Set<string>;
  className?: string;
}

function wordKey(word: PlacedWord): string {
  return `${word.number}-${word.direction}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function CluePanel({ words, board, solvedWords = new Set(), className }: CluePanelProps) {
  const { activeWord, selectWord } = board;

  const acrossWords = words.filter((w) => w.direction === "across");
  const downWords = words.filter((w) => w.direction === "down");

  // Scroll the active clue into view within its container.
  const activeClueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeClueRef.current) return;
    activeClueRef.current.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [activeWord]);

  function isActiveClue(word: PlacedWord): boolean {
    return (
      activeWord?.word.number === word.number &&
      activeWord?.word.direction === word.direction
    );
  }

  function renderClueList(list: PlacedWord[]) {
    return list.map((word) => {
      const active = isActiveClue(word);
      const solved = solvedWords.has(wordKey(word));
      const clueText = word.clue ?? `Kata nomor ${word.number}`;

      return (
        <div
          key={wordKey(word)}
          ref={active ? activeClueRef : undefined}
          role="button"
          tabIndex={0}
          aria-pressed={active}
          aria-label={`${word.number}. ${clueText}${solved ? " — selesai" : ""}`}
          onClick={() => selectWord(word, word.direction)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              selectWord(word, word.direction);
            }
          }}
          className={cn(
            "cursor-pointer rounded-md border-[1.5px] px-3.5 py-2.5 text-[13.5px] leading-snug transition-all duration-150",
            active
              ? "border-brand-500 bg-brand-50 font-semibold"
              : "border-transparent hover:bg-line-warm",
            solved && !active && "opacity-60",
          )}
        >
          <strong>{word.number}.</strong>{" "}
          <span className={cn(solved && "line-through decoration-teal-500/60")}>{clueText}</span>
          {solved && (
            <CheckCircle2
              className="ml-1.5 inline size-4 align-text-bottom text-teal-500"
              aria-hidden="true"
            />
          )}
        </div>
      );
    });
  }

  // ── Render ────────────────────────────────────────────────────────────────

  function renderGroup(
    label: string,
    ariaLabel: string,
    list: PlacedWord[],
    empty: string,
    className?: string,
  ) {
    return (
      <div role="group" aria-label={ariaLabel} className={className}>
        <div className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-secondary">
          {label}
        </div>
        <div className="flex flex-col gap-2">
          {list.length === 0 ? (
            <p className="py-2 text-sm text-ink-secondary">{empty}</p>
          ) : (
            renderClueList(list)
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col rounded-lg border border-line-warm bg-page p-5 shadow-card sm:p-7",
        className,
      )}
    >
      <h2 className="mb-5 border-b-2 border-line-warm pb-3 text-center font-display text-xl font-extrabold text-ink">
        Panel Petunjuk
      </h2>
      <div className="flex-1 overflow-y-auto overscroll-contain pr-1.5">
        {renderGroup("Mendatar", "Soal mendatar", acrossWords, "Tidak ada soal mendatar.")}
        {renderGroup("Menurun", "Soal menurun", downWords, "Tidak ada soal menurun.", "mt-[18px]")}
      </div>
    </div>
  );
}
