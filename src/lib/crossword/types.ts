export type Direction = "across" | "down";

export interface WordInput {
  answer: string;
  clue?: string;
}

export interface PlacedWord {
  answer: string; // compact uppercase
  display: string; // human form (may contain spaces)
  clue?: string;
  row: number;
  col: number;
  direction: Direction;
  number: number;
}

export interface Cell {
  row: number;
  col: number;
  letter: string; // filled cells only
}

export interface Layout {
  width: number;
  height: number;
  cells: Cell[];
  words: PlacedWord[];
  unplaced: WordInput[]; // words that could not be placed
  warnings: string[];
}

export interface GenerateOptions {
  seed?: number; // deterministic RNG seed
  maxWidth?: number; // default 15
  maxHeight?: number; // default 15
  maxRetries?: number; // default 50
  allowUnplaced?: boolean; // default true
}