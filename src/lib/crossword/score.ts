import type { Direction } from "./types";
import { normalizeAnswer } from "./normalize";

export interface ScoreExpected {
  number: number;
  direction: Direction;
  answer: string;
}

export interface ScoreResult {
  correctWords: number;
  totalWords: number;
  scorePercent: number;
}

export function scoreKey(item: { number: number; direction: Direction }): string {
  return `${item.number}-${item.direction}`;
}

/**
 * Score a set of submitted answers against the expected words.
 *
 * `submitted` keys identify a word as `${number}-${direction}`; values are the
 * typed answers and are compared case-insensitively after normalization.
 * Missing submissions count as incorrect. Percent is rounded to 2 decimals.
 */
export function scoreAttempt(
  expected: ScoreExpected[],
  submitted: Record<string, string>,
): ScoreResult {
  const list = expected ?? [];
  const totalWords = list.length;
  let correctWords = 0;

  for (const item of list) {
    const raw = submitted?.[scoreKey(item)];
    if (raw === undefined || raw === null) continue;
    if (normalizeAnswer(String(raw)) === normalizeAnswer(item.answer)) {
      correctWords++;
    }
  }

  const scorePercent =
    totalWords === 0 ? 0 : Math.round((correctWords / totalWords) * 10000) / 100;

  return { correctWords, totalWords, scorePercent };
}