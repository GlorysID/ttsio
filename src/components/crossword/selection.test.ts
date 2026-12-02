import { describe, expect, it } from "vitest";
import type { Layout, PlacedWord } from "@/lib/crossword/index";
import { cellFocus, cellSelect, resolveSelection, wordAt } from "./selection";

/**
 * Layout: a small cross where an ACROSS word "GURU" (row 2) intersects a
 * DOWN word "UJIAN" (col 2). Cell (2,2) is the intersection and holds letter
 * "U" in both words. Clue numbers are arbitrary.
 */
function makeLayout(): Layout {
  const across: PlacedWord = {
    answer: "GURU",
    display: "GURU",
    row: 2,
    col: 0,
    direction: "across",
    number: 1,
    clue: "Orang yang mengajar",
  };
  const down: PlacedWord = {
    answer: "UJIAN",
    display: "UJIAN",
    row: 0,
    col: 2,
    direction: "down",
    number: 2,
    clue: "Tes di sekolah",
  };
  const cells = new Set<string>();
  for (let i = 0; i < 4; i++) cells.add(`2,${i}`); // across row 2
  for (let i = 0; i < 5; i++) cells.add(`${i},2`); // down col 2
  return {
    width: 5,
    height: 5,
    words: [across, down],
    cells: [...cells].map((k) => {
      const [row, col] = k.split(",").map(Number);
      return { row: row!, col: col!, letter: "" };
    }),
    unplaced: [],
    warnings: [],
  };
}

describe("wordAt", () => {
  const layout = makeLayout();

  it("finds the across word on its row", () => {
    expect(wordAt(layout, 2, 0, "across")?.answer).toBe("GURU");
  });

  it("finds the down word on its column", () => {
    expect(wordAt(layout, 0, 2, "down")?.answer).toBe("UJIAN");
  });

  it("returns null when no word runs that way through the cell", () => {
    expect(wordAt(layout, 0, 2, "across")).toBeNull();
  });
});

describe("resolveSelection", () => {
  const layout = makeLayout();

  it("honours the preferred direction when a word exists there", () => {
    const sel = resolveSelection(layout, 0, 2, "down");
    expect(sel.word?.direction).toBe("down");
    expect(sel.direction).toBe("down");
  });

  it("flips to the other direction only when preferred is empty", () => {
    // Cell (0,2) is only part of the down word; an "across" preference flips.
    const sel = resolveSelection(layout, 0, 2, "across");
    expect(sel.word?.direction).toBe("down");
    expect(sel.direction).toBe("down");
  });
});

describe("cellSelect (user click) vs cellFocus (programmatic focus)", () => {
  const layout = makeLayout();

  /**
   * THE BUG: selecting a "menurun" (down) clue set the active word to down,
   * then the board focused the active input, whose `onFocus` ran the SAME
   * handler as click — which saw "same cell already active" and toggled the
   * direction straight back to "across".
   */
  it("REGRESSION: focus sync must NOT toggle a freshly-selected down word", () => {
    // Simulate: user clicked the "UJIAN" (down) clue → active = down at (0,2).
    const active = { cell: { row: 0, col: 2 }, direction: "down" as const };

    // The board then focuses the active cell's input. This must be a no-op.
    const result = cellFocus(layout, 0, 2, active);
    expect(result).toBeNull(); // NO state change, NO toggle
  });

  it("cellFocus still resolves a NEW cell (without toggling)", () => {
    const active = { cell: { row: 2, col: 0 }, direction: "across" as const };
    const result = cellFocus(layout, 0, 2, active);
    expect(result?.direction).toBe("down"); // resolves, no toggle weirdness
  });

  it("a genuine second CLICK on the active cell DOES toggle direction", () => {
    const active = { cell: { row: 2, col: 2 }, direction: "across" as const };
    const result = cellSelect(layout, 2, 2, active);
    expect(result.direction).toBe("down");
    expect(result.word?.answer).toBe("UJIAN");
  });

  it("clicking a different cell resolves normally (no toggle)", () => {
    const active = { cell: { row: 2, col: 0 }, direction: "across" as const };
    const result = cellSelect(layout, 0, 2, active);
    expect(result.direction).toBe("down");
  });

  /**
   * THE REPORTED BUG: user picks a "menurun" (down) clue, then taps one of its
   * cells in the grid to type. The click used to flip the active word back to
   * "across". With a pinned word the click must stay inside it — even when the
   * cell is the one already active (which is the usual case, because a clue
   * selection moves focus to the word's start cell).
   */
  it("REGRESSION: clicking a cell of a PINNED down word keeps it down", () => {
    const active = {
      cell: { row: 0, col: 2 }, // start of the down word
      direction: "down" as const,
      pinnedKey: "2-down", // user just chose the UJIAN (down) clue
    };
    const atStart = cellSelect(layout, 0, 2, active);
    expect(atStart.direction).toBe("down");
    expect(atStart.keepPinned).toBe(true);

    // Click the intersection cell (2,2), which belongs to BOTH the pinned down
    // word (UJIAN runs down col 2) and the across word (GURU runs across row 2).
    const atIntersection = cellSelect(layout, 2, 2, active);
    expect(atIntersection.direction).toBe("down"); // stays on the pinned word
    expect(atIntersection.word?.answer).toBe("UJIAN");
    expect(atIntersection.keepPinned).toBe(true);
  });

  it("clicking OUTSIDE the pinned word releases the pin and resolves fresh", () => {
    const active = {
      cell: { row: 0, col: 2 },
      direction: "down" as const,
      pinnedKey: "2-down",
    };
    // (2,3) is in GURU (across row 2) but NOT in the down word (col 2).
    const result = cellSelect(layout, 2, 3, active);
    expect(result.keepPinned).toBe(false);
    expect(result.direction).toBe("across");
  });

  it("without a pin, clicking the active cell toggles (click-twice idiom)", () => {
    // No pinnedKey => the user arrived here by clicking a cell, not a clue.
    const active = {
      cell: { row: 2, col: 2 },
      direction: "across" as const,
      pinnedKey: null,
    };
    const result = cellSelect(layout, 2, 2, active);
    expect(result.keepPinned).toBe(false);
    expect(result.direction).toBe("down");
    expect(result.word?.answer).toBe("UJIAN");
  });

  it("selecting down, then focusing the same cell, keeps direction = down", () => {
    // Full sequence that used to break:
    const afterClueSelect = {
      cell: { row: 0, col: 2 },
      direction: "down" as const,
    };
    const focusResult = cellFocus(layout, 0, 2, afterClueSelect);
    // Nothing changes → the board stays on the down word.
    expect(focusResult).toBeNull();
    expect(afterClueSelect.direction).toBe("down");
  });
});
