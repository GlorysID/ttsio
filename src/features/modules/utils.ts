import { normalizeAnswer } from "@/lib/crossword";
import type { LayoutData } from "./schema";

/** Owner or ADMIN may edit, publish, regenerate and delete a module. */
export function canManageModule(
  user: { id: string; role: string },
  mod: { createdById: string },
): boolean {
  return user.role === "ADMIN" || mod.createdById === user.id;
}

/** Split an incoming word list against stored word ids so rows can be updated in place. */
export function diffWords<T extends { id?: string }>(
  existingIds: string[],
  incoming: T[],
): { toUpdate: (T & { id: string })[]; toCreate: T[]; toDeleteIds: string[] } {
  const existing = new Set(existingIds);
  const toUpdate: (T & { id: string })[] = [];
  const toCreate: T[] = [];
  const kept = new Set<string>();
  for (const w of incoming) {
    if (w.id && existing.has(w.id) && !kept.has(w.id)) {
      kept.add(w.id);
      toUpdate.push(w as T & { id: string });
    } else {
      toCreate.push(w);
    }
  }
  return { toUpdate, toCreate, toDeleteIds: existingIds.filter((id) => !kept.has(id)) };
}

/**
 * Answers of words that have no placement in the layout. The layout JSON
 * stores words without ids, so the match key is the normalized answer.
 */
export function findUnplacedWords(
  words: { id?: string; answer: string }[],
  layout: LayoutData,
): string[] {
  const placed = new Set(layout.words.map((w) => normalizeAnswer(w.answer)));
  return words.filter((w) => !placed.has(normalizeAnswer(w.answer))).map((w) => w.answer);
}
