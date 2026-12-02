/**
 * Sanitization helpers for AI-produced crossword words.
 *
 * This module is intentionally dependency-free and NEVER throws: it is the
 * last line of defence between untrusted model output and the deterministic
 * layout engine (`src/lib/crossword`).
 */

export const MIN_ANSWER_LEN = 3;
export const MAX_ANSWER_LEN = 15;

export interface RawWordInput {
  answer: string;
  clue?: string;
}

/** A normalized, layout-ready word. */
export interface SanitizedWord {
  /** Compact uppercase A-Z token, e.g. "KUALALUMPUR". */
  answer: string;
  /** Original human form, e.g. "Kuala Lumpur". */
  display: string;
  /** Trimmed Indonesian clue. */
  clue: string;
}

export interface DroppedWord {
  answer: string;
  reason: string;
}

export interface SanitizeResult {
  words: SanitizedWord[];
  dropped: DroppedWord[];
}

/** Strip diacritics without ever throwing on exotic input. */
function stripDiacritics(input: string): string {
  try {
    return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch {
    return input;
  }
}

/**
 * Normalize an arbitrary value into a compact uppercase A-Z string.
 * Non-strings yield "".
 */
export function normalizeAnswerText(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return stripDiacritics(raw)
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

/**
 * Sanitize raw AI words.
 *
 * - answer: uppercased, diacritics/spaces/non-A-Z removed
 * - display: human original form preserved
 * - duplicates dropped by normalized answer (first wins)
 * - answers shorter than 3 or longer than 15 dropped
 * - clues trimmed
 *
 * @returns `{ words, dropped }`; never throws.
 */
export function sanitizeWords(raw: unknown): SanitizeResult {
  const words: SanitizedWord[] = [];
  const dropped: DroppedWord[] = [];
  const seen = new Set<string>();

  const list: unknown[] = Array.isArray(raw) ? raw : [];

  for (const item of list) {
    try {
      if (!item || typeof item !== "object") {
        dropped.push({ answer: "", reason: "invalid_entry" });
        continue;
      }
      const record = item as Record<string, unknown>;
      const answerRaw = typeof record.answer === "string" ? record.answer : "";
      const clueRaw = typeof record.clue === "string" ? record.clue : "";

      const answer = normalizeAnswerText(answerRaw);

      if (answer.length < MIN_ANSWER_LEN) {
        dropped.push({ answer: answer || answerRaw.trim(), reason: "too_short" });
        continue;
      }
      if (answer.length > MAX_ANSWER_LEN) {
        dropped.push({ answer, reason: "too_long" });
        continue;
      }
      if (seen.has(answer)) {
        dropped.push({ answer, reason: "duplicate" });
        continue;
      }

      seen.add(answer);
      const displayRaw = stripDiacritics(answerRaw).trim();
      words.push({
        answer,
        display: displayRaw.length > 0 ? displayRaw : answer,
        clue: clueRaw.trim(),
      });
    } catch {
      // Defensive: malformed entries should never abort the batch.
      dropped.push({ answer: "", reason: "invalid_entry" });
    }
  }

  return { words, dropped };
}