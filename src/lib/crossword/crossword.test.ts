import { describe, expect, it } from "vitest";
import {
  generateLayout,
  normalizeAnswer,
  numberCells,
  scoreAttempt,
  validateLayout,
  buildGrid,
  toAscii,
  type Layout,
  type PlacedWord,
} from "./index";

const CAPITALS = [
  { answer: "JAKARTA" },
  { answer: "BANGKOK" },
  { answer: "MANILA" },
  { answer: "HANOI" },
  { answer: "KUALALUMPUR" },
];

function visibleLetters(layout: Layout): string {
  return layout.cells.map((c) => `${c.row},${c.col},${c.letter}`).join("|");
}

describe("normalizeAnswer", () => {
  it("strips spaces, diacritics and case", () => {
    expect(normalizeAnswer("Kuala Lumpur")).toBe("KUALALUMPUR");
    expect(normalizeAnswer("  Éclair! ")).toBe("ECLAIR");
    expect(normalizeAnswer("naïve café")).toBe("NAIVECAFE");
    expect(normalizeAnswer("a-b_c 123")).toBe("ABC");
    expect(normalizeAnswer("---")).toBe("");
  });
});

describe("generateLayout — basic capitals", () => {
  it("places all capitals, connected, valid and deterministic", () => {
    const a = generateLayout(CAPITALS, { seed: 42 });
    const b = generateLayout(CAPITALS, { seed: 42 });

    expect(a.unplaced).toEqual([]);
    expect(a.warnings).toEqual([]);
    expect(validateLayout(a).valid).toBe(true);
    expect(a.words.length).toBe(CAPITALS.length);

    // Deep-equal determinism for a fixed seed.
    expect(a).toEqual(b);
  });

  it("keeps display forms while answers are compact", () => {
    const layout = generateLayout([{ answer: "Kuala Lumpur" }], { seed: 1 });
    const word = layout.words[0]!;
    expect(word.answer).toBe("KUALALUMPUR");
    expect(word.display).toBe("Kuala Lumpur");
  });
});

describe("numbering", () => {
  it("assigns exact numbers and shares the number at a dual start cell", () => {
    const words: PlacedWord[] = [
      { answer: "CAT", display: "CAT", row: 0, col: 0, direction: "across", number: 0 },
      { answer: "CAR", display: "CAR", row: 0, col: 0, direction: "down", number: 0 },
      { answer: "TON", display: "TON", row: 0, col: 2, direction: "down", number: 0 },
    ];
    numberCells(words);

    const get = (answer: string, direction: string) =>
      words.find((w) => w.answer === answer && w.direction === direction)!.number;

    expect(get("CAT", "across")).toBe(1);
    expect(get("CAR", "down")).toBe(1); // shares number with CAT
    expect(get("TON", "down")).toBe(2);
  });

  it("produces a valid layout for the manual fixture", () => {
    const words: PlacedWord[] = [
      { answer: "CAT", display: "CAT", row: 0, col: 0, direction: "across", number: 0 },
      { answer: "CAR", display: "CAR", row: 0, col: 0, direction: "down", number: 0 },
      { answer: "TON", display: "TON", row: 0, col: 2, direction: "down", number: 0 },
    ];
    numberCells(words);
    const grid = buildGrid(words);
    const cells = [...grid.entries()].map(([k, state]) => {
      const idx = k.indexOf(",");
      return {
        row: Number(k.slice(0, idx)),
        col: Number(k.slice(idx + 1)),
        letter: state.across ?? state.down!,
      };
    });
    const layout: Layout = {
      width: 3,
      height: 3,
      cells,
      words,
      unplaced: [],
      warnings: [],
    };
    const result = validateLayout(layout);
    expect(result.valid).toBe(true);
  });
});

describe("determinism", () => {
  it("same input + seed => identical; different seed => still valid", () => {
    const one = generateLayout(CAPITALS, { seed: 7 });
    const two = generateLayout(CAPITALS, { seed: 7 });
    expect(one).toEqual(two);

    const other = generateLayout(CAPITALS, { seed: 999 });
    expect(validateLayout(other).valid).toBe(true);
    expect(other.words.length).toBe(CAPITALS.length);
    // The two layouts need not match; just both must be valid.
    expect(validateLayout(one).valid).toBe(true);
  });

  it("createRng is deterministic", async () => {
    const { createRng } = await import("./rng");
    const a = createRng(123);
    const b = createRng(123);
    const seqA = [a(), a(), a()];
    const seqB = [b(), b(), b()];
    expect(seqA).toEqual(seqB);
  });
});

describe("unplaceable words", () => {
  it("reports unplaced + warnings and keeps the placed subset valid/connected", () => {
    const layout = generateLayout(
      [{ answer: "QQQ" }, { answer: "XYZ" }, { answer: "QATAR" }],
      { seed: 5 },
    );

    expect(layout.unplaced.length).toBeGreaterThan(0);
    expect(layout.warnings.some((w) => w.includes("Tidak dapat menempatkan"))).toBe(true);
    expect(layout.words.length).toBeGreaterThan(0);

    const result = validateLayout(layout);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("allowUnplaced:false throws when words cannot be placed", () => {
    expect(() =>
      generateLayout([{ answer: "QQQ" }, { answer: "XYZ" }, { answer: "QATAR" }], {
        seed: 5,
        allowUnplaced: false,
      }),
    ).toThrow();
  });
});

describe("validateLayout — negative cases", () => {
  it("catches a letter conflict", () => {
    const words: PlacedWord[] = [
      { answer: "CAT", display: "CAT", row: 0, col: 0, direction: "across", number: 1 },
      { answer: "DOG", display: "DOG", row: 0, col: 0, direction: "down", number: 1 },
    ];
    const layout: Layout = {
      width: 3,
      height: 3,
      cells: [
        { row: 0, col: 0, letter: "C" },
        { row: 0, col: 1, letter: "A" },
        { row: 0, col: 2, letter: "T" },
        { row: 1, col: 0, letter: "O" },
        { row: 2, col: 0, letter: "G" },
      ],
      words,
      unplaced: [],
      warnings: [],
    };
    const result = validateLayout(layout);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Konflik huruf"))).toBe(true);
  });

  it("catches accidental adjacency words", () => {
    const words: PlacedWord[] = [
      { answer: "CAT", display: "CAT", row: 0, col: 0, direction: "across", number: 1 },
      { answer: "DOG", display: "DOG", row: 1, col: 0, direction: "across", number: 2 },
    ];
    const layout: Layout = {
      width: 3,
      height: 3,
      cells: [
        { row: 0, col: 0, letter: "C" },
        { row: 0, col: 1, letter: "A" },
        { row: 0, col: 2, letter: "T" },
        { row: 1, col: 0, letter: "D" },
        { row: 1, col: 1, letter: "O" },
        { row: 1, col: 2, letter: "G" },
      ],
      words,
      unplaced: [],
      warnings: [],
    };
    const result = validateLayout(layout);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Adjasensi"))).toBe(true);
  });

  it("catches out-of-bounds words", () => {
    const words: PlacedWord[] = [
      { answer: "HELLO", display: "HELLO", row: 0, col: 0, direction: "across", number: 1 },
    ];
    const layout: Layout = {
      width: 3,
      height: 1,
      cells: [
        { row: 0, col: 0, letter: "H" },
        { row: 0, col: 1, letter: "E" },
        { row: 0, col: 2, letter: "L" },
      ],
      words,
      unplaced: [],
      warnings: [],
    };
    const result = validateLayout(layout);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("luar batas"))).toBe(true);
  });
});

describe("scoreAttempt", () => {
  it("counts mixed correct/incorrect submissions", () => {
    const expected = [
      { number: 1, direction: "across" as const, answer: "JAKARTA" },
      { number: 2, direction: "down" as const, answer: "BANGKOK" },
      { number: 3, direction: "across" as const, answer: "MANILA" },
    ];
    const result = scoreAttempt(expected, {
      "1-across": "jakarta", // case-insensitive
      "2-down": "BANGKOK ", // trailing space tolerated
      "3-across": "SURABAYA", // wrong
    });
    expect(result.correctWords).toBe(2);
    expect(result.totalWords).toBe(3);
    expect(result.scorePercent).toBe(66.67);
  });

  it("handles empty submissions and empty expected", () => {
    expect(scoreAttempt([], {})).toEqual({
      correctWords: 0,
      totalWords: 0,
      scorePercent: 0,
    });
    const expected = [{ number: 1, direction: "down" as const, answer: "HANOI" }];
    expect(scoreAttempt(expected, {}).correctWords).toBe(0);
    expect(scoreAttempt(expected, { "1-down": "hanoi" }).scorePercent).toBe(100);
  });
});

describe("edge cases", () => {
  it("handles a single word", () => {
    const layout = generateLayout([{ answer: "INDONESIA" }], { seed: 3 });
    expect(layout.words.length).toBe(1);
    expect(layout.unplaced).toEqual([]);
    expect(validateLayout(layout).valid).toBe(true);
    expect(layout.width).toBe(9);
    expect(layout.height).toBe(1);
    expect(layout.words[0]!.number).toBe(1);
  });

  it("dedupes duplicate words", () => {
    const layout = generateLayout(
      [
        { answer: "JAKARTA", clue: "a" },
        { answer: "jakarta", clue: "b" },
        { answer: "JAKARTA", clue: "c" },
      ],
      { seed: 1 },
    );
    expect(layout.words.length).toBe(1);
  });

  it("drops all too-short words into an empty layout with a warning", () => {
    const layout = generateLayout([{ answer: "AB" }, { answer: "XY" }], { seed: 1 });
    expect(layout.words).toEqual([]);
    expect(layout.cells).toEqual([]);
    expect(layout.width).toBe(0);
    expect(layout.height).toBe(0);
    expect(layout.warnings.length).toBeGreaterThan(0);
    expect(validateLayout(layout).valid).toBe(true);
  });

  it("respects maxWidth/maxHeight bounds", () => {
    const layout = generateLayout(CAPITALS, { seed: 11, maxWidth: 12, maxHeight: 12 });
    expect(layout.width).toBeLessThanOrEqual(12);
    expect(layout.height).toBeLessThanOrEqual(12);
    expect(validateLayout(layout).valid).toBe(true);
  });
});

describe("ascii rendering", () => {
  it("renders a grid of the expected height", () => {
    const layout = generateLayout([{ answer: "CAT" }], { seed: 1 });
    const ascii = toAscii(layout);
    expect(ascii.split("\n").length).toBe(layout.height);
    void visibleLetters(layout);
  });
});