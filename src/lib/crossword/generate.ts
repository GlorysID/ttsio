import type { Direction, GenerateOptions, Layout, PlacedWord, WordInput } from "./types";
import { normalizeAnswer } from "./normalize";
import { createRng, shuffle } from "./rng";
import {
  buildGrid,
  cellKey,
  type Coord,
  type Grid,
  gridLetter,
  isOccupied,
  isOccupiedDir,
  wordCoords,
} from "./grid";
import { numberCells } from "./number";

const MIN_LEN = 3;
const MAX_LEN = 15;

interface Entry {
  answer: string; // normalized, uppercase A-Z
  display: string; // original human form
  clue?: string;
  order: number; // original index, stable tie-break
}

interface Box {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
}

interface Candidate {
  row: number;
  col: number;
  direction: Direction;
  crossings: number;
  score: number;
}

/** Normalize + dedupe the raw input list. */
function prepareEntries(words: readonly WordInput[]): {
  entries: Entry[];
  dropped: Entry[];
} {
  const seen = new Set<string>();
  const entries: Entry[] = [];
  const dropped: Entry[] = [];
  words.forEach((word, index) => {
    const answer = normalizeAnswer(word.answer ?? "");
    const display = (word.answer ?? "").trim();
    const entry: Entry = { answer, display: display || answer, clue: word.clue, order: index };
    if (answer.length < MIN_LEN || answer.length > MAX_LEN) {
      dropped.push(entry);
      return;
    }
    if (seen.has(answer)) return; // dedupe
    seen.add(answer);
    entries.push(entry);
  });
  return { entries, dropped };
}

function boxOfCoords(coords: readonly Coord[]): Box {
  let minRow = Infinity;
  let maxRow = -Infinity;
  let minCol = Infinity;
  let maxCol = -Infinity;
  for (const { row, col } of coords) {
    if (row < minRow) minRow = row;
    if (row > maxRow) maxRow = row;
    if (col < minCol) minCol = col;
    if (col > maxCol) maxCol = col;
  }
  return { minRow, maxRow, minCol, maxCol };
}

function boxOfPlaced(words: readonly PlacedWord[]): Box | null {
  if (words.length === 0) return null;
  const coords: Coord[] = [];
  for (const word of words) coords.push(...wordCoords(word));
  return boxOfCoords(coords);
}

function unionBox(a: Box | null, b: Box): Box {
  if (!a) return b;
  return {
    minRow: Math.min(a.minRow, b.minRow),
    maxRow: Math.max(a.maxRow, b.maxRow),
    minCol: Math.min(a.minCol, b.minCol),
    maxCol: Math.max(a.maxCol, b.maxCol),
  };
}

function boxFits(box: Box, maxWidth: number, maxHeight: number): boolean {
  return box.maxCol - box.minCol + 1 <= maxWidth && box.maxRow - box.minRow + 1 <= maxHeight;
}

/** Coordinates a word would occupy starting at (row, col). */
function coordsFor(
  row: number,
  col: number,
  direction: Direction,
  length: number,
): Coord[] {
  const out: Coord[] = [];
  for (let i = 0; i < length; i++) {
    out.push(direction === "across" ? { row, col: col + i } : { row: row + i, col });
  }
  return out;
}

/**
 * Legality check for placing `entry` at (row, col, direction) on `grid`.
 * Enforces overlap agreement, no same-direction overlap, no unintended
 * adjacency, and an existing intersection.
 */
function canPlace(
  grid: Grid,
  entry: Entry,
  row: number,
  col: number,
  direction: Direction,
): { ok: boolean; crossings: number } {
  const coords = coordsFor(row, col, direction, entry.answer.length);
  let crossings = 0;

  for (let i = 0; i < coords.length; i++) {
    const { row: r, col: c } = coords[i]!;
    const letter = entry.answer[i]!;
    const state = grid.get(cellKey(r, c));

    if (state) {
      // A cell may hold at most one word per direction.
      if (isOccupiedDir(grid, r, c, direction)) return { ok: false, crossings: 0 };
      const perpendicular = direction === "across" ? state.down : state.across;
      if (perpendicular === undefined) return { ok: false, crossings: 0 };
      if (perpendicular !== letter) return { ok: false, crossings: 0 };
      crossings++;
    } else {
      // Empty cell: perpendicular neighbours must be empty (no accidental adjacency).
      const perpendicularNeighbours: Coord[] =
        direction === "across"
          ? [
              { row: r - 1, col: c },
              { row: r + 1, col: c },
            ]
          : [
              { row: r, col: c - 1 },
              { row: r, col: c + 1 },
            ];
      for (const n of perpendicularNeighbours) {
        if (isOccupied(grid, n.row, n.col)) return { ok: false, crossings: 0 };
      }
    }
  }

  // Cells directly before start / after end along the direction must be empty.
  const before =
    direction === "across" ? { row, col: col - 1 } : { row: row - 1, col };
  const after =
    direction === "across"
      ? { row, col: col + entry.answer.length }
      : { row: row + entry.answer.length, col };
  if (isOccupied(grid, before.row, before.col)) return { ok: false, crossings: 0 };
  if (isOccupied(grid, after.row, after.col)) return { ok: false, crossings: 0 };

  if (crossings === 0) return { ok: false, crossings: 0 };
  return { ok: true, crossings };
}

/** All distinct candidate placements produced by letter matches. */
function enumerateCandidates(
  grid: Grid,
  placed: readonly PlacedWord[],
  entry: Entry,
): { row: number; col: number; direction: Direction }[] {
  const seen = new Set<string>();
  const out: { row: number; col: number; direction: Direction }[] = [];

  for (const word of placed) {
    for (let i = 0; i < entry.answer.length; i++) {
      for (let j = 0; j < word.answer.length; j++) {
        if (entry.answer[i] !== word.answer[j]) continue;
        const direction: Direction = word.direction === "across" ? "down" : "across";
        let row: number;
        let col: number;
        if (word.direction === "across") {
          row = word.row - i;
          col = word.col + j;
        } else {
          row = word.row + j;
          col = word.col - i;
        }
        const key = `${row},${col},${direction}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ row, col, direction });
      }
    }
  }
  return out;
}

interface AttemptResult {
  placed: PlacedWord[];
  unplaced: Entry[];
}

function attemptLayout(
  entries: readonly Entry[],
  rng: () => number,
  opts: Required<Pick<GenerateOptions, "maxWidth" | "maxHeight">>,
): AttemptResult {
  const { maxWidth, maxHeight } = opts;
  const placed: PlacedWord[] = [];
  const unplaced: Entry[] = [];
  let grid: Grid = new Map();

  // Seed: longest word placed ACROSS at the canvas centre.
  const seedIndex = entries.findIndex((e) => e.answer.length <= maxWidth);
  if (seedIndex === -1) {
    return { placed, unplaced: entries.slice() };
  }
  const pool = entries.filter((_, i) => i !== seedIndex);
  const seed = entries[seedIndex]!;
  const seedRow = Math.floor(maxHeight / 2);
  const seedCol = Math.max(0, Math.floor((maxWidth - seed.answer.length) / 2));
  const seedWord: PlacedWord = {
    answer: seed.answer,
    display: seed.display,
    clue: seed.clue,
    row: seedRow,
    col: seedCol,
    direction: "across",
    number: 0,
  };
  placed.push(seedWord);
  grid = buildGrid(placed);

  for (const entry of pool) {
    const rawCandidates = enumerateCandidates(grid, placed, entry);
    let best: Candidate | null = null;
    const bestSet: Candidate[] = [];

    for (const raw of rawCandidates) {
      const check = canPlace(grid, entry, raw.row, raw.col, raw.direction);
      if (!check.ok) continue;

      const coords = coordsFor(raw.row, raw.col, raw.direction, entry.answer.length);
      const candBox = boxOfCoords(coords);
      const merged = unionBox(boxOfPlaced(placed), candBox);
      if (!boxFits(merged, maxWidth, maxHeight)) continue;

      const area = (merged.maxRow - merged.minRow + 1) * (merged.maxCol - merged.minCol + 1);
      const centerRow =
        raw.direction === "across" ? raw.row : raw.row + (entry.answer.length - 1) / 2;
      const centerCol =
        raw.direction === "across" ? raw.col + (entry.answer.length - 1) / 2 : raw.col;
      const centerDist =
        Math.abs(centerRow - (maxHeight - 1) / 2) + Math.abs(centerCol - (maxWidth - 1) / 2);

      const acrossCount = placed.filter((w) => w.direction === "across").length;
      const downCount = placed.length - acrossCount;
      const isMinority =
        (raw.direction === "across" && acrossCount <= downCount) ||
        (raw.direction === "down" && downCount <= acrossCount);
      const balanceBonus = isMinority ? 3 : 0;

      const score = check.crossings * 100 - area * 1.5 - centerDist * 2 + balanceBonus;
      const candidate: Candidate = {
        row: raw.row,
        col: raw.col,
        direction: raw.direction,
        crossings: check.crossings,
        score,
      };

      if (best === null || candidate.score > best.score + 1e-9) {
        best = candidate;
        bestSet.length = 0;
        bestSet.push(candidate);
      } else if (Math.abs(candidate.score - best.score) <= 1e-9) {
        bestSet.push(candidate);
      }
    }

    if (bestSet.length === 0) {
      unplaced.push(entry);
      continue;
    }

    // Deterministic RNG tie-break among equally-scored candidates.
    const chosen = bestSet[Math.floor(rng() * bestSet.length)]!;
    const word: PlacedWord = {
      answer: entry.answer,
      display: entry.display,
      clue: entry.clue,
      row: chosen.row,
      col: chosen.col,
      direction: chosen.direction,
      number: 0,
    };
    placed.push(word);
    grid = buildGrid(placed);
  }

  return { placed, unplaced };
}

function attemptArea(placed: readonly PlacedWord[]): number {
  const box = boxOfPlaced(placed);
  if (!box) return 0;
  return (box.maxRow - box.minRow + 1) * (box.maxCol - box.minCol + 1);
}

/** Trim so min row/col = 0 and (re)assign crossword numbers. */
function finalize(placed: PlacedWord[], width: number, height: number, warnings: string[], unplaced: WordInput[]): Layout {
  let normalized = placed;
  if (placed.length > 0) {
    const box = boxOfPlaced(placed)!;
    normalized = placed.map((word) => ({
      ...word,
      row: word.row - box.minRow,
      col: word.col - box.minCol,
    }));
    numberCells(normalized);
    const finalBox = boxOfPlaced(normalized)!;
    width = finalBox.maxCol + 1;
    height = finalBox.maxRow + 1;
  } else {
    width = 0;
    height = 0;
  }

  const cells: Layout["cells"] = [];
  const grid = buildGrid(normalized);
  const keys = [...grid.keys()]
    .map((k) => {
      const idx = k.indexOf(",");
      return { row: Number(k.slice(0, idx)), col: Number(k.slice(idx + 1)) };
    })
    .sort((a, b) => a.row - b.row || a.col - b.col);
  for (const { row, col } of keys) {
    const letter = gridLetter(grid.get(cellKey(row, col)));
    if (letter !== undefined) cells.push({ row, col, letter });
  }

  return {
    width,
    height,
    cells,
    words: normalized
      .slice()
      .sort((a, b) => a.number - b.number || a.row - b.row || a.col - b.col),
    unplaced,
    warnings,
  };
}

export function generateLayout(words: WordInput[], opts: GenerateOptions = {}): Layout {
  const maxWidth = opts.maxWidth ?? 15;
  const maxHeight = opts.maxHeight ?? 15;
  const maxRetries = opts.maxRetries ?? 50;
  const allowUnplaced = opts.allowUnplaced ?? true;
  const seed = opts.seed ?? 1;

  const { entries, dropped } = prepareEntries(words ?? []);

  const warnings: string[] = [];
  if (dropped.length > 0) {
    warnings.push(
      `Kata diabaikan (panjang harus ${MIN_LEN}-${MAX_LEN}): ${dropped
        .map((d) => d.display)
        .join(", ")}`,
    );
  }

  if (entries.length === 0) {
    warnings.push("Tidak ada kata valid untuk dibuat layout.");
    return { width: 0, height: 0, cells: [], words: [], unplaced: [], warnings };
  }

  const rng = createRng(seed);
  const baseOrder = entries
    .slice()
    .sort((a, b) => b.answer.length - a.answer.length || a.order - b.order);

  let best: AttemptResult | null = null;
  let bestScore = Infinity;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let order: Entry[];
    if (attempt === 0) {
      order = baseOrder;
    } else {
      const shuffled = shuffle(entries, rng);
      // Keep the longest word as the seed for a sane centre placement.
      let longestIdx = 0;
      for (let i = 1; i < shuffled.length; i++) {
        if (shuffled[i]!.answer.length > shuffled[longestIdx]!.answer.length) longestIdx = i;
      }
      const tmp = shuffled[0]!;
      shuffled[0] = shuffled[longestIdx]!;
      shuffled[longestIdx] = tmp;
      order = shuffled;
    }

    const result = attemptLayout(order, rng, { maxWidth, maxHeight });
    const score = result.unplaced.length * 1000 + attemptArea(result.placed);
    if (result.unplaced.length === 0) {
      best = result;
      break;
    }
    if (score < bestScore) {
      bestScore = score;
      best = result;
    }
  }

  const resolved = best ?? { placed: [], unplaced: entries };
  const unplacedInputs: WordInput[] = resolved.unplaced.map((e) => ({
    answer: e.display,
    clue: e.clue,
  }));

  for (const e of resolved.unplaced) {
    warnings.push(`Tidak dapat menempatkan: ${e.display}`);
  }

  if (!allowUnplaced && unplacedInputs.length > 0) {
    throw new Error(
      `Tidak dapat menempatkan semua kata: ${unplacedInputs
        .map((u) => u.answer)
        .join(", ")}`,
    );
  }

  return finalize(resolved.placed, 0, 0, warnings, unplacedInputs);
}