import type { Layout, PlacedWord } from "./types";
import { buildGrid, cellKey, isOccupied, wordCoords } from "./grid";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Independently re-check a layout, without trusting the generator.
 *
 * Checks:
 *  1. every word is in bounds and its length matches its cells;
 *  2. letters agree at intersections (and no same-direction overlap);
 *  3. numbering is monotonic and start cells are correct;
 *  4. connectivity (all words reachable through intersections);
 *  5. no accidental adjacency words.
 */
export function validateLayout(layout: Layout): ValidationResult {
  const errors: string[] = [];
  const words = layout.words ?? [];

  if (layout.width < 0 || layout.height < 0) {
    errors.push(`Dimensi tidak valid: ${layout.width}x${layout.height}`);
  }

  // --- 1. bounds + length ---
  for (const word of words) {
    if (!word.answer || word.answer.length < 1) {
      errors.push(`Kata kosong pada #${word.number} ${word.direction}`);
      continue;
    }
    if (!/^[A-Z]+$/.test(word.answer)) {
      errors.push(`Kata tidak ternormalisasi: "${word.answer}"`);
    }
    const coords = wordCoords(word);
    for (const { row, col } of coords) {
      if (row < 0 || col < 0 || row >= layout.height || col >= layout.width) {
        errors.push(
          `Kata ${word.answer} di luar batas pada (${row},${col}) [${layout.width}x${layout.height}]`,
        );
      }
    }
  }

  // --- 2. letter agreement / overlap ---
  const occupied = new Map<string, { across?: string; down?: string }>();
  for (const word of words) {
    const coords = wordCoords(word);
    for (let i = 0; i < coords.length; i++) {
      const { row, col } = coords[i]!;
      const k = cellKey(row, col);
      const state = occupied.get(k) ?? {};
      const letter = word.answer[i]!;
      const existing = word.direction === "across" ? state.across : state.down;
      if (existing !== undefined) {
        errors.push(
          `Tumpang tindih dua arah sama (${word.direction}) di (${row},${col}) pada ${word.answer}`,
        );
      } else if (word.direction === "across") {
        state.across = letter;
      } else {
        state.down = letter;
      }
      occupied.set(k, state);
    }
  }
  for (const [k, state] of occupied) {
    if (state.across !== undefined && state.down !== undefined && state.across !== state.down) {
      const { row, col } = parseKey(k);
      errors.push(
        `Konflik huruf di (${row},${col}): across="${state.across}" down="${state.down}"`,
      );
    }
  }

  const grid = buildGrid(words);

  // --- 2b. layout.cells must match the words ---
  const cellMap = new Map<string, string>();
  for (const cell of layout.cells ?? []) {
    cellMap.set(cellKey(cell.row, cell.col), cell.letter);
  }
  for (const [k, state] of occupied) {
    const { row, col } = parseKey(k);
    const display = state.across ?? state.down;
    if (cellMap.get(k) !== display) {
      errors.push(`Sel (${row},${col}) tidak sesuai daftar cells (harusnya "${display}")`);
    }
  }

  // --- 3. numbering + start cells ---
  for (const word of words) {
    const before =
      word.direction === "across"
        ? { row: word.row, col: word.col - 1 }
        : { row: word.row - 1, col: word.col };
    if (isOccupied(grid, before.row, before.col)) {
      errors.push(
        `Kata ${word.answer} (#${word.number}) tidak dimulai pada sel awal ${word.direction}`,
      );
    }
    if (word.number <= 0) {
      errors.push(`Kata ${word.answer} tidak memiliki nomor`);
    }
  }

  // Recompute numbers and compare.
  const expected = computeNumbers(words);
  for (const word of words) {
    const exp = expected.get(numberKey(word));
    if (exp !== undefined && exp !== word.number) {
      errors.push(
        `Nomor kata ${word.answer} (${word.direction}) salah: ${word.number}, harusnya ${exp}`,
      );
    }
  }

  // --- 4. connectivity ---
  if (words.length > 1) {
    const reachable = connectedWords(words);
    if (reachable.size !== words.length) {
      const disconnected = words.filter((w) => !reachable.has(numberKey(w)));
      errors.push(
        `Layout tidak terhubung. Kata terputus: ${disconnected
          .map((w) => w.answer)
          .join(", ")}`,
      );
    }
  }

  // --- 5. accidental adjacency words ---
  // Every maximal run of >= 2 filled cells (in either direction) must
  // correspond exactly to a declared placed word. Any run that is not declared
  // is an accidental adjacency word.
  const declared = new Set<string>();
  for (const word of words) {
    declared.add(`${word.row},${word.col},${word.direction}`);
  }

  const checkRun = (startRow: number, startCol: number, direction: "across" | "down"): void => {
    const dr = direction === "down" ? 1 : 0;
    const dc = direction === "across" ? 1 : 0;

    const beforeRow = startRow - dr;
    const beforeCol = startCol - dc;
    if (isOccupied(grid, beforeRow, beforeCol)) return; // not a run start

    let length = 0;
    while (isOccupied(grid, startRow + dr * length, startCol + dc * length)) length++;

    if (length >= 2 && !declared.has(`${startRow},${startCol},${direction}`)) {
      errors.push(
        `Adjasensi tak sengaja: kata ${direction} tak terdaftar di (${startRow},${startCol}) panjang ${length}`,
      );
    }
  };

  const seenCells = new Set<string>();
  for (const k of occupied.keys()) {
    if (seenCells.has(k)) continue;
    const { row, col } = parseKey(k);
    seenCells.add(k);
    checkRun(row, col, "across");
    checkRun(row, col, "down");
  }

  return { valid: errors.length === 0, errors };
}

function parseKey(k: string): { row: number; col: number } {
  const idx = k.indexOf(",");
  return { row: Number(k.slice(0, idx)), col: Number(k.slice(idx + 1)) };
}

function numberKey(word: PlacedWord): string {
  return `${word.row},${word.col},${word.direction}`;
}

/** Recompute numbers from scratch (mirrors numberCells but pure). */
function computeNumbers(words: readonly PlacedWord[]): Map<string, number> {
  const map = new Map<string, number>();
  const grid = buildGrid(words);
  if (grid.size === 0) return map;

  const rows = [...grid.keys()].map((k) => Number(k.slice(0, k.indexOf(","))));
  const cols = [...grid.keys()].map((k) => Number(k.slice(k.indexOf(",") + 1)));
  const maxRow = Math.max(...rows);
  const maxCol = Math.max(...cols);

  const byCell = new Map<string, number>();
  let next = 1;
  for (let row = 0; row <= maxRow; row++) {
    for (let col = 0; col <= maxCol; col++) {
      if (!isOccupied(grid, row, col)) continue;
      const startsAcross = !isOccupied(grid, row, col - 1) && isOccupied(grid, row, col + 1);
      const startsDown = !isOccupied(grid, row - 1, col) && isOccupied(grid, row + 1, col);
      if (startsAcross || startsDown) {
        byCell.set(cellKey(row, col), next);
        next++;
      }
    }
  }

  for (const word of words) {
    const direct = byCell.get(cellKey(word.row, word.col));
    map.set(numberKey(word), direct ?? 0);
  }
  return map;
}

/**
 * Flood fill over words, connecting any two words that intersect at a cell.
 * Returns the set of `numberKey`s reachable from the first word.
 */
function connectedWords(words: readonly PlacedWord[]): Set<string> {
  const result = new Set<string>();
  if (words.length === 0) return result;

  // Map each cell to the words occupying it.
  const cellToWords = new Map<string, PlacedWord[]>();
  for (const word of words) {
    for (const { row, col } of wordCoords(word)) {
      const k = cellKey(row, col);
      const list = cellToWords.get(k) ?? [];
      list.push(word);
      cellToWords.set(k, list);
    }
  }

  const stack: PlacedWord[] = [words[0]!];
  result.add(numberKey(words[0]!));
  while (stack.length > 0) {
    const current = stack.pop()!;
    const occupiedCells = new Set<string>();
    for (const { row, col } of wordCoords(current)) {
      occupiedCells.add(cellKey(row, col));
      const list = cellToWords.get(cellKey(row, col)) ?? [];
      for (const other of list) {
        if (other === current) continue;
        const key = numberKey(other);
        if (!result.has(key)) {
          result.add(key);
          stack.push(other);
        }
      }
    }
    void occupiedCells;
  }

  return result;
}