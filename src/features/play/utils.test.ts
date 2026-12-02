import { describe, expect, it, vi } from "vitest";
import {
  challengeRewardEarned,
  hintTargetIndex,
  isFirstPass,
  isPassed,
  attemptProgress,
  scoreWords,
  toClientLayout,
} from "./utils";
import type { Layout } from "@/lib/crossword/index";

/**
 * BUG 1 regression: the hint letter used to be dropped into the first EMPTY
 * cell on the client while the server chose the first EMPTY-OR-WRONG cell.
 * When an earlier cell holds a wrong (non-empty) letter the two diverge.
 */
describe("hintTargetIndex (BUG 1 — hint letter cell alignment)", () => {
  const answer = "KUALA";

  it("returns the first empty position when nothing is typed", () => {
    expect(hintTargetIndex(["", "", "", "", ""], answer)).toBe(0);
    expect(hintTargetIndex([], answer)).toBe(0);
  });

  it("skips already-correct leading letters", () => {
    // K U _ _ _ → the first unrevealed is index 2
    expect(hintTargetIndex(["K", "U", "", "", ""], answer)).toBe(2);
  });

  it("REGRESSION: a wrong-but-filled earlier cell yields the EARLIER index", () => {
    // Player typed K Q _ _ _ — index 1 is wrong (Q ≠ U) and index 2 is empty.
    // The server (and now the client) must target index 1, NOT the first empty
    // cell at index 2 (which is what the old client scan did).
    const typed = ["K", "Q", "", "", ""];
    expect(hintTargetIndex(typed, answer)).toBe(1);

    // And the letter it would reveal is the one correct for index 1.
    const idx = hintTargetIndex(typed, answer);
    expect(answer[idx]).toBe("U");
  });

  it("ignores case when comparing typed letters", () => {
    expect(hintTargetIndex(["k", "u", "", "", ""], answer)).toBe(2);
    expect(hintTargetIndex(["k", "x", "", "", ""], answer)).toBe(1);
  });

  it("returns -1 when the whole word is already correct", () => {
    expect(hintTargetIndex(["K", "U", "A", "L", "A"], answer)).toBe(-1);
  });

  it("agrees with toClientLayout's placeholder answer length (coordinate order)", () => {
    // The client builds `currentLetters` over wordCoords(word) where word.answer
    // is "X".repeat(length); the index must be valid for that same list.
    const layout: Layout = {
      width: 5,
      height: 1,
      cells: [0, 1, 2, 3, 4].map((col) => ({ row: 0, col, letter: answer[col]! })),
      words: [
        {
          number: 1,
          row: 0,
          col: 0,
          direction: "across",
          answer,
          display: "Kuala",
          clue: "Ibu kota Malaysia",
        },
      ],
      unplaced: [],
      warnings: [],
    };
    const client = toClientLayout(layout);
    const cw = client.words[0]!;
    expect(cw.answer).toBe("XXXXX");
    // Index is within the placeholder-length coordinate list.
    const idx = hintTargetIndex(["K", "Q", "", "", ""], answer);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(idx).toBeLessThan(cw.answer.length);
  });
});

/** BUG 6: per-word correctness map powers board colouring without answers. */
describe("scoreWords (BUG 6 — per-word correctness feedback)", () => {
  const words = [
    { id: "w1", answer: "KUALA" },
    { id: "w2", answer: "LUMPUR" },
    { id: "w3", answer: "JOHOR" },
  ];

  it("flags exactly the correct words, exposing no answers", () => {
    const result = scoreWords(words, {
      w1: "KUALA", // correct
      w2: "LUMPXR", // wrong
      w3: "", // untouched
    });

    expect(result).toEqual([
      { wordId: "w1", correct: true },
      { wordId: "w2", correct: false },
      { wordId: "w3", correct: false },
    ]);
    // Only ids + booleans — the answer never appears in the payload.
    const json = JSON.stringify(result);
    expect(json).not.toContain("KUALA");
    expect(JSON.stringify(Object.keys(result[0]!))).not.toContain("answer");
  });
});

/**
 * BUG 2 predicate (kept in sync with startAttempt + checkPlayAccess): a
 * class-scoped challenge for another class must NOT grant play.
 */
describe("challenge play predicate (BUG 2 — class scoping)", () => {
  function challengePlayable(
    challenge: { classId: string | null } | null,
    memberClassIds: readonly string[],
  ): boolean {
    return (
      challenge !== null &&
      (challenge.classId === null || memberClassIds.includes(challenge.classId))
    );
  }

  it("grants play for a GLOBAL challenge (classId null)", () => {
    expect(challengePlayable({ classId: null }, [])).toBe(true);
  });

  it("grants play for a challenge scoped to the student's OWN class", () => {
    expect(challengePlayable({ classId: "C1" }, ["C1", "C2"])).toBe(true);
  });

  it("DENIES play for a challenge scoped to ANOTHER class", () => {
    expect(challengePlayable({ classId: "C9" }, ["C1", "C2"])).toBe(false);
  });

  it("denies when there is no challenge at all", () => {
    expect(challengePlayable(null, ["C1"])).toBe(false);
  });
});

describe("challengeRewardEarned", () => {
  it("is true at or above the passing score", () => {
    expect(challengeRewardEarned(75, 75)).toBe(true);
  });
  it("is false below the passing score", () => {
    expect(challengeRewardEarned(74, 75)).toBe(false);
  });
  it("never rewards a zero score, even when kkm is 0", () => {
    expect(challengeRewardEarned(0, 0)).toBe(false);
  });
});

describe("isPassed", () => {
  it("false without a best score", () => expect(isPassed(null, 70)).toBe(false));
  it("false below the KKM", () => expect(isPassed(69, 70)).toBe(false));
  it("true at the KKM", () => expect(isPassed(70, 70)).toBe(true));
});

describe("isFirstPass", () => {
  const txWith = (count: number) => ({ attempt: { count: vi.fn().mockResolvedValue(count) } });

  it("false without querying when the attempt fails", async () => {
    const tx = txWith(0);
    expect(await isFirstPass(tx, "u1", "m1", "a1", 60, 70)).toBe(false);
    expect(tx.attempt.count).not.toHaveBeenCalled();
  });
  it("true with no earlier pass, excluding the current attempt", async () => {
    const tx = txWith(0);
    expect(await isFirstPass(tx, "u1", "m1", "a1", 80, 70)).toBe(true);
    expect(tx.attempt.count).toHaveBeenCalledWith({
      where: { userId: "u1", moduleId: "m1", status: "COMPLETED", score: { gte: 70 }, id: { not: "a1" } },
    });
  });
  it("false with an earlier pass", async () => {
    expect(await isFirstPass(txWith(1), "u1", "m1", "a1", 80, 70)).toBe(false);
  });
});

describe("attemptProgress (XP and streak only on the first pass)", () => {
  const prev = { lastPlayedDate: "2020-01-01", currentStreak: 3, bestStreak: 5 };
  const play = { correctWords: 5, totalWords: 10, durationSec: 9999, hintsUsed: 0 };

  it("no first pass: 0 XP, streak untouched", () => {
    expect(attemptProgress(false, prev, play)).toEqual({
      xp: 0,
      currentStreak: 3,
      bestStreak: 5,
      lastPlayedDate: "2020-01-01",
    });
  });

  it("first pass: XP and streak move, lastPlayedDate = today", () => {
    const r = attemptProgress(true, prev, play);
    expect(r.xp).toBeGreaterThan(0);
    expect(r.currentStreak).toBe(1); // 2020 is a gap -> resets to 1
    expect(r.lastPlayedDate).not.toBe("2020-01-01");
  });

  it("a later pass of the same module (firstPass=false) earns nothing again", () => {
    expect(attemptProgress(false, null, play)).toMatchObject({ xp: 0, currentStreak: 0, lastPlayedDate: null });
  });
});
