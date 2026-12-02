import type { Direction, PlacedWord } from "./types";

/** Per-cell occupancy. A cell may hold at most one across and one down letter. */
export interface CellState {
  across?: string;
  down?: string;
}

export type Grid = Map<string, CellState>;

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseKey(key: string): { row: number; col: number } {
  const idx = key.indexOf(",");
  return { row: Number(key.slice(0, idx)), col: Number(key.slice(idx + 1)) };
}

export interface Coord {
  row: number;
  col: number;
}

/** The ordered list of grid coordinates covered by a placed word. */
export function wordCoords(word: PlacedWord): Coord[] {
  const out: Coord[] = [];
  for (let i = 0; i < word.answer.length; i++) {
    out.push(
      word.direction === "across"
        ? { row: word.row, col: word.col + i }
        : { row: word.row + i, col: word.col },
    );
  }
  return out;
}

export function buildGrid(words: readonly PlacedWord[]): Grid {
  const grid: Grid = new Map();
  for (const word of words) {
    const coords = wordCoords(word);
    for (let i = 0; i < coords.length; i++) {
      const { row, col } = coords[i]!;
      const k = cellKey(row, col);
      const state = grid.get(k) ?? {};
      if (word.direction === "across") state.across = word.answer[i];
      else state.down = word.answer[i];
      grid.set(k, state);
    }
  }
  return grid;
}

export function gridLetter(state: CellState | undefined): string | undefined {
  if (!state) return undefined;
  return state.across ?? state.down;
}

export function isOccupied(grid: Grid, row: number, col: number): boolean {
  return grid.has(cellKey(row, col));
}

export function isOccupiedDir(
  grid: Grid,
  row: number,
  col: number,
  direction: Direction,
): boolean {
  const state = grid.get(cellKey(row, col));
  if (!state) return false;
  return direction === "across" ? state.across !== undefined : state.down !== undefined;
}

/** Bounding box of a set of words, or null when empty. */
export function boundingBox(
  words: readonly PlacedWord[],
): { minRow: number; maxRow: number; minCol: number; maxCol: number } | null {
  if (words.length === 0) return null;
  let minRow = Infinity;
  let maxRow = -Infinity;
  let minCol = Infinity;
  let maxCol = -Infinity;
  for (const word of words) {
    for (const { row, col } of wordCoords(word)) {
      if (row < minRow) minRow = row;
      if (row > maxRow) maxRow = row;
      if (col < minCol) minCol = col;
      if (col > maxCol) maxCol = col;
    }
  }
  return { minRow, maxRow, minCol, maxCol };
}