import "server-only";

import { prisma } from "@/lib/db";
import { canStudentPlay } from "@/features/modules/visibility";
import type { ClientWord } from "./actions";
import { toClientLayout, type ClientLayout } from "./utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ModuleForPlay {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  difficulty: string;
  kkm: number;
  gridWidth: number;
  gridHeight: number;
  /** Sanitised layout — no `answer`/`letter`. See `toClientLayout`. */
  layout: ClientLayout;
  words: ClientWord[];
}

export interface PastAttempt {
  id: string;
  score: number | null;
  correctWords: number;
  totalWords: number;
  durationSec: number | null;
  completedAt: Date | null;
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * Fetch a published module with word metadata (no answers) for display.
 * Returns null when not found or not published.
 */
export async function getModuleForPlay(
  moduleId: string,
): Promise<ModuleForPlay | null> {
  const dbModule = await prisma.module.findUnique({
    where: { id: moduleId },
    include: { words: true },
  });

  if (!dbModule || dbModule.status !== "PUBLISHED") return null;

  let layout: ClientLayout;
  try {
    // ⚠️ Sanitise before returning — answers must never reach the client.
    layout = toClientLayout(JSON.parse(dbModule.layoutJson));
  } catch {
    return null;
  }

  const words: ClientWord[] = dbModule.words.map((w) => ({
    id: w.id,
    number: w.number,
    direction: w.direction,
    row: w.row,
    col: w.col,
    clue: w.clue,
    // `display` is the human answer form — never forward it.
    display: null,
    length: w.answer.length,
  }));

  return {
    id: dbModule.id,
    title: dbModule.title,
    subject: dbModule.subject,
    gradeLevel: dbModule.gradeLevel,
    difficulty: dbModule.difficulty,
    kkm: dbModule.kkm,
    gridWidth: dbModule.gridWidth,
    gridHeight: dbModule.gridHeight,
    layout,
    words,
  };
}

/**
 * Fetch the user's past completed attempts for a module (for "Coba Lagi" UX).
 * Ordered newest-first.
 */
export async function getStudentAttempts(
  userId: string,
  moduleId: string,
): Promise<PastAttempt[]> {
  const rows = await prisma.attempt.findMany({
    where: { userId, moduleId, status: "COMPLETED" },
    orderBy: { completedAt: "desc" },
    select: {
      id: true,
      score: true,
      correctWords: true,
      totalWords: true,
      durationSec: true,
      completedAt: true,
    },
  });

  return rows;
}

// ─── Play-access check (read-only, for BUG 5) ─────────────────────────────────

export type PlayAccessReason =
  | "OK"
  | "MODULE_NOT_FOUND"
  | "MODULE_NOT_PUBLISHED"
  | "MODULE_NOT_ASSIGNED";

export interface PlayAccessResult {
  reason: PlayAccessReason;
  /** Present only when `reason === "OK"`. */
  module: ModuleForPlay | null;
}

/**
 * Read-only mirror of `startAttempt`'s access rules, used by the play page to
 * decide between rendering and `notFound()` WITHOUT creating an Attempt row
 * (BUG 5 — attempt creation is moved off the render path).
 *
 * A student may play when the module is PUBLISHED and `canStudentPlay` (class
 * teacher's / admin's module, or an active DailyChallenge for them).
 */
export async function checkPlayAccess(
  moduleId: string,
  userId: string,
): Promise<PlayAccessResult> {
  const dbModule = await prisma.module.findUnique({
    where: { id: moduleId },
    include: { words: true },
  });

  if (!dbModule) return { reason: "MODULE_NOT_FOUND", module: null };
  if (dbModule.status !== "PUBLISHED") {
    return { reason: "MODULE_NOT_PUBLISHED", module: null };
  }

  if (!(await canStudentPlay(userId, moduleId))) {
    return { reason: "MODULE_NOT_ASSIGNED", module: null };
  }

  // Build the sanitised `ModuleForPlay` (no answers) for display.
  let layout: ClientLayout;
  try {
    layout = toClientLayout(JSON.parse(dbModule.layoutJson));
  } catch {
    return { reason: "MODULE_NOT_FOUND", module: null };
  }

  const words: ClientWord[] = dbModule.words.map((w) => ({
    id: w.id,
    number: w.number,
    direction: w.direction,
    row: w.row,
    col: w.col,
    clue: w.clue,
    display: null,
    length: w.answer.length,
  }));

  return {
    reason: "OK",
    module: {
      id: dbModule.id,
      title: dbModule.title,
      subject: dbModule.subject,
      gradeLevel: dbModule.gradeLevel,
      difficulty: dbModule.difficulty,
      kkm: dbModule.kkm,
      gridWidth: dbModule.gridWidth,
      gridHeight: dbModule.gridHeight,
      layout,
      words,
    },
  };
}
