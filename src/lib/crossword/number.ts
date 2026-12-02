import type { PlacedWord } from "./types";
import { buildGrid, cellKey, isOccupied, isOccupiedDir } from "./grid";

/**
 * Assign crossword numbers in place (mutates `words[].number`).
 *
 * Row-major scan of the filled grid:
 *  - a cell starts an ACROSS word if the left neighbour is empty/oob AND the
 *    right neighbour is in-bounds and filled;
 *  - a cell starts a DOWN word if the up neighbour is empty/oob AND the down
 *    neighbour is in-bounds and filled.
 *
 * Numbers increase left-to-right, top-to-bottom over unique start cells; an
 * across and a down word sharing a start cell share the number.
 */
export function numberCells(words: PlacedWord[]): void {
  const grid = buildGrid(words);

  const rows = [...grid.keys()].map((k) => Number(k.slice(0, k.indexOf(","))));
  const cols = [...grid.keys()].map((k) => Number(k.slice(k.indexOf(",") + 1)));
  if (rows.length === 0) return;

  const maxRow = Math.max(...rows);
  const maxCol = Math.max(...cols);

  const numberByCell = new Map<string, number>();
  let next = 1;

  for (let row = 0; row <= maxRow; row++) {
    for (let col = 0; col <= maxCol; col++) {
      if (!isOccupied(grid, row, col)) continue;

      const leftOccupied = isOccupied(grid, row, col - 1);
      const rightOccupied = isOccupied(grid, row, col + 1);
      const upOccupied = isOccupied(grid, row - 1, col);
      const downOccupied = isOccupied(grid, row + 1, col);

      // A word "starts" at this cell only if it is at least 2 letters long.
      const startsAcross = !leftOccupied && rightOccupied;
      const startsDown = !upOccupied && downOccupied;

      if (startsAcross || startsDown) {
        numberByCell.set(cellKey(row, col), next);
        next++;
      }
    }
  }

  for (const word of words) {
    let number = numberByCell.get(cellKey(word.row, word.col));
    if (number === undefined) {
      // Fallback: locate the cell that actually starts this word.
      for (const { row, col } of wordCells(word)) {
        const n = numberByCell.get(cellKey(row, col));
        if (
          n !== undefined &&
          (isOccupiedDir(grid, row, col, word.direction) ||
            isOccupiedDir(grid, row, col, word.direction === "across" ? "down" : "across"))
        ) {
          number = n;
          break;
        }
      }
    }
    word.number = number ?? 0;
  }
}

function wordCells(word: PlacedWord): { row: number; col: number }[] {
  const out: { row: number; col: number }[] = [];
  for (let i = 0; i < word.answer.length; i++) {
    out.push(
      word.direction === "across"
        ? { row: word.row, col: word.col + i }
        : { row: word.row + i, col: word.col },
    );
  }
  return out;
}