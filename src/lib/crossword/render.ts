import type { Layout } from "./types";

/**
 * Render a layout as an ASCII grid ("#" for empty cells, letters for filled).
 * Purely for debugging / demo output.
 */
export function toAscii(layout: Layout): string {
  const grid: string[][] = [];
  for (let r = 0; r < layout.height; r++) {
    grid.push(new Array<string>(layout.width).fill("#"));
  }
  for (const cell of layout.cells) {
    if (grid[cell.row]) grid[cell.row]![cell.col] = cell.letter;
  }
  const lines: string[] = [];
  for (let r = 0; r < layout.height; r++) {
    lines.push(grid[r]!.join(" "));
  }
  return lines.join("\n");
}