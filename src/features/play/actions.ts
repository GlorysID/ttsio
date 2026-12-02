"use server";

import "server-only";

import { prisma } from "@/lib/db";
import { assertRole } from "@/lib/auth-guards";
import { canStudentPlay } from "@/features/modules/visibility";
import { isModuleLockedFor } from "@/features/student/queries";
import { validateAttemptOwner } from "@/lib/server-validate";
import { fail, type ActionFail } from "@/lib/action-result";
import { normalizeAnswer } from "@/lib/crossword/index";
import { todayWIB, xpForLevel } from "@/lib/dates";
import {
  toClientLayout,
  challengeRewardEarned,
  isFirstPass,
  isPassed,
  attemptProgress,
  hintTargetIndex,
  scoreWords,
  type ClientLayout,
  type WordResult,
} from "./utils";
import type { Layout } from "@/lib/crossword/index";

// ─── Types ────────────────────────────────────────────────────────────────────

/** Word metadata safe to send to the client — no `answer` field. */
export interface ClientWord {
  id: string;
  number: number;
  direction: string;
  row: number;
  col: number;
  clue: string;
  /**
   * Always `null`. The DB `Word.display` is the human form of the answer
   * (e.g. "Kuala Lumpur") and leaks the solution, so it is never forwarded.
   * Kept in the type for wire-compatibility; no client component reads it.
   */
  display: string | null;
  /** Answer length — needed so the board knows cell count, but not the answer. */
  length: number;
}

export interface StartAttemptResult {
  attemptId: string;
  /**
   * Parsed layoutJson from the Module row, sanitised for the client.
   * Contains grid geometry + clue text ONLY — never `answer`/`letter`.
   * Produced exclusively by `toClientLayout` (see ./utils).
   */
  layout: ClientLayout;
  /** Words without answers — safe for the client. */
  words: ClientWord[];
  hintsRemaining: number;
  moduleTitle: string;
}

export interface UseHintResult {
  /** The revealed letter, or `null` when there is nothing left to reveal. */
  letter: string | null;
  /**
   * Index (within the word's cell order, i.e. `wordCoords(word)`) at which the
   * letter must be placed. `null` iff `letter` is `null`. BUG 1: the client
   * MUST use this index — the previous "first empty cell" scan diverged from
   * the server whenever an earlier cell held a WRONG (non-empty) letter.
   */
  index: number | null;
  hintsRemaining: number;
}

export interface SubmitResult {
  scorePercent: number;
  xpEarned: number;
  /** Reached the module's KKM. */
  passed: boolean;
  /** First pass of this module: the only attempt that earns XP and streak. */
  firstPass: boolean;
  correctWords: number;
  totalWords: number;
  durationSec: number;
  streak: number;
  /**
   * Per-word correctness for the player's OWN submission (BUG 6). Contains
   * only `{ wordId, correct }` — no answers, no typed text — so it is safe to
   * send to the client and lets the board colour correct words without
   * flashing every filled word red on an imperfect score.
   */
  wordResults: WordResult[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const INITIAL_HINTS = 3;

/** Thrown inside the submit transaction when another submit already closed the attempt. */
class AttemptAlreadySubmitted extends Error {}

// ─── 1. startAttempt ─────────────────────────────────────────────────────────

/**
 * Create a new IN_PROGRESS Attempt for the given module.
 *
 * Security:
 *   - `answer` is NEVER included in the returned `words` array.
 *   - The returned `layout` is sanitised via `toClientLayout`, so neither
 *     `words[].answer` nor `cells[].letter` ever reach the client.
 *
 * Access (BUG E): the student must actually be entitled to play the module —
 * `canStudentPlay` (class teacher's / admin's module, or an active
 * DailyChallenge for them). Otherwise
 * `MODULE_NOT_ASSIGNED`.
 *
 * Class attribution (BUG D): when no `classId` is passed, it is resolved from
 * the student's classes taught by the module's author, so class reports
 * are populated. A caller-supplied `classId` is validated for membership.
 */
export async function startAttempt(
  moduleId: string,
  classId?: string,
): Promise<StartAttemptResult> {
  const session = await assertRole("STUDENT", "TEACHER", "ADMIN");
  const userId = session.user.id;

  // Fetch module — must be published.
  const dbModule = await prisma.module.findUnique({
    where: { id: moduleId },
    include: { words: true },
  });

  if (!dbModule) {
    throw new Error("MODULE_NOT_FOUND");
  }
  if (dbModule.status !== "PUBLISHED") {
    throw new Error("MODULE_NOT_PUBLISHED");
  }

  // ── Authorization + class resolution (BUG E + BUG D) ─────────────────────
  if (!(await canStudentPlay(userId, moduleId))) {
    throw new Error("MODULE_NOT_ASSIGNED");
  }
  if (await isModuleLockedFor(userId, session.user.role, moduleId)) {
    throw new Error("MODULE_LOCKED");
  }

  // Classes of the student whose teacher authored this module (for attribution).
  const memberships = await prisma.classMember.findMany({
    where: { userId },
    select: { classId: true, class: { select: { teacherId: true } } },
  });
  const memberClassIds = new Set(memberships.map((m) => m.classId));
  const authorClassIds = memberships
    .filter((m) => m.class.teacherId === dbModule.createdById)
    .map((m) => m.classId);

  // Resolve the classId to record on the attempt.
  let resolvedClassId: string | null = null;
  if (classId) {
    // Never trust caller input: the user must actually be a member.
    if (!memberClassIds.has(classId)) {
      throw new Error("FORBIDDEN");
    }
    resolvedClassId = classId;
  } else if (authorClassIds.length > 0) {
    // Deterministic pick when several classes match (seed data relies on stable values).
    resolvedClassId = [...authorClassIds].sort()[0]!;
  }
  // Otherwise: admin / challenge-only → null classId is fine.

  // Create the attempt row.
  const attempt = await prisma.attempt.create({
    data: {
      userId,
      moduleId,
      classId: resolvedClassId,
      status: "IN_PROGRESS",
      startedAt: new Date(),
      totalWords: dbModule.words.length,
    },
  });

  // Strip answers from words before returning. `display` (the human answer
  // form) is dropped too — it is not used client-side and would leak.
  const clientWords: ClientWord[] = dbModule.words.map((w) => ({
    id: w.id,
    number: w.number,
    direction: w.direction,
    row: w.row,
    col: w.col,
    clue: w.clue,
    display: null,
    length: w.answer.length,
  }));

  // Parse layoutJson — stored as a JSON string in the DB.
  let parsedLayout: Layout;
  try {
    parsedLayout = JSON.parse(dbModule.layoutJson) as Layout;
  } catch {
    throw new Error("INVALID_LAYOUT_JSON");
  }

  // ⚠️ Sanitise: answers must NEVER cross the server → client boundary.
  const layout = toClientLayout(parsedLayout);

  return {
    attemptId: attempt.id,
    layout,
    words: clientWords,
    hintsRemaining: INITIAL_HINTS,
    moduleTitle: dbModule.title,
  };
}

// ─── 2. useHint ──────────────────────────────────────────────────────────────

/**
 * Reveal the first unrevealed letter of a word as a cheap hint.
 *
 * Hints are lightweight.
 * Increments `Attempt.hintsUsed` by 1 and marks
 * the `AttemptAnswer` row for this word as `usedHint = true`.
 *
 * Returns the revealed letter so the client can place it on the board.
 */
export async function useHint(
  attemptId: string,
  wordId: string,
  /** The letters the player has already typed for this word, in order. */
  currentLetters: string[],
): Promise<UseHintResult | ActionFail> {
  const session = await assertRole("STUDENT", "TEACHER", "ADMIN");
  const userId = session.user.id;

  const attempt = await validateAttemptOwner(attemptId, userId);
  if (await isModuleLockedFor(userId, session.user.role, attempt.moduleId)) {
    return fail("Modul ini masih terkunci. Selesaikan level sebelumnya dulu.");
  }
  // The teacher may have returned the module to draft mid-attempt.
  const hintModule = await prisma.module.findUnique({ where: { id: attempt.moduleId }, select: { status: true } });
  if (hintModule?.status !== "PUBLISHED") return fail("Modul ini sudah tidak tersedia.");

  // Guard: hints exhausted (tracked in the Attempt row via hintsUsed).
  // We use a simple cap: max INITIAL_HINTS hints total per attempt.
  if (attempt.hintsUsed >= INITIAL_HINTS) {
    return {
      letter: null,
      index: null,
      hintsRemaining: 0,
    };
  }

  // Fetch the word (server-side — has the real answer).
  const word = await prisma.word.findUnique({ where: { id: wordId } });
  if (!word || word.moduleId !== attempt.moduleId) {
    throw new Error("WORD_NOT_FOUND");
  }

  // Find the first position that is empty OR wrong. BUG 1: the SAME helper is
  // used by the client to place the letter, and its index is returned below so
  // the two can never drift.
  const answer = word.answer.toUpperCase();
  const targetIndex = hintTargetIndex(currentLetters, answer);
  const revealedLetter =
    targetIndex >= 0 ? (answer[targetIndex] ?? null) : null;

  if (!revealedLetter || targetIndex < 0) {
    // Word already fully correct — no hint needed.
    return {
      letter: null,
      index: null,
      hintsRemaining: INITIAL_HINTS - attempt.hintsUsed,
    };
  }

  // Persist hint usage.
  //
  // BUG 2 FIX: the `AttemptAnswer.id` scheme is shared with `submitAttempt`
  // (`${attemptId}_${wordId}`), NOT a separate `_hint` suffix. A hint and the
  // eventual submit for the same word therefore touch ONE row instead of two,
  // so aggregation queries that count rows no longer double-count. The Prisma
  // schema has no `@@unique([attemptId, wordId])`, so this deterministic id is
  // the mechanism that keeps the pair on a single row.
  //
  // Race guard: the cap is enforced by the conditional `updateMany`, not by the
  // `attempt.hintsUsed` read above, so parallel calls cannot exceed INITIAL_HINTS.
  const granted = await prisma.$transaction(async (tx) => {
    const { count } = await tx.attempt.updateMany({
      where: {
        id: attemptId,
        status: "IN_PROGRESS",
        hintsUsed: { lt: INITIAL_HINTS },
      },
      data: { hintsUsed: { increment: 1 } },
    });
    if (count === 0) return false;
    await tx.attemptAnswer.upsert({
      where: { id: `${attemptId}_${wordId}` },
      create: {
        id: `${attemptId}_${wordId}`,
        attemptId,
        wordId,
        usedHint: true,
        isCorrect: false,
      },
      update: { usedHint: true },
    });
    return true;
  });

  if (!granted) {
    return {
      letter: null,
      index: null,
      hintsRemaining: 0,
    };
  }

  return {
    letter: revealedLetter,
    index: targetIndex,
    hintsRemaining: INITIAL_HINTS - (attempt.hintsUsed + 1),
  };
}

// ─── 3. submitAttempt ────────────────────────────────────────────────────────

/**
 * Score and persist a completed attempt.
 *
 * `submitted` is keyed by `wordId` (DB primary key of the Word row).
 * Values are the full typed word strings reconstructed by `extractAllWordAnswers`
 * on the client before calling this action.
 *
 * The server fetches the real answers from DB and scores independently —
 * the client-supplied map is NEVER trusted for correctness.
 */
export async function submitAttempt(
  attemptId: string,
  submitted: Record<string, string>,
): Promise<SubmitResult | ActionFail> {
  const session = await assertRole("STUDENT", "TEACHER", "ADMIN");
  const userId = session.user.id;

  const attempt = await validateAttemptOwner(attemptId, userId);

  // The module may have become locked since the attempt started.
  if (await isModuleLockedFor(userId, session.user.role, attempt.moduleId)) {
    return fail("Modul ini masih terkunci. Selesaikan level sebelumnya dulu.");
  }

  // Fetch module + authoritative words.
  const dbModule = await prisma.module.findUnique({
    where: { id: attempt.moduleId },
    include: { words: true },
  });
  if (!dbModule) throw new Error("MODULE_NOT_FOUND");
  // The teacher may have returned the module to draft mid-attempt.
  if (dbModule.status !== "PUBLISHED") return fail("Modul ini sudah tidak tersedia.");

  const now = new Date();
  const durationSec = Math.floor(
    (now.getTime() - attempt.startedAt.getTime()) / 1000,
  );

  // ── Server-side scoring ───────────────────────────────────────────────────
  let correctWords = 0;
  const answerRows: {
    attemptId: string;
    wordId: string;
    submitted: string;
    isCorrect: boolean;
    usedHint: boolean;
  }[] = [];

  // Hint flags written by useHint under the deterministic id `${attemptId}_${wordId}`.
  const hinted = new Map(
    (
      await prisma.attemptAnswer.findMany({ where: { attemptId }, select: { id: true, usedHint: true } })
    ).map((r) => [r.id, r.usedHint]),
  );

  for (const word of dbModule.words) {
    const typedRaw = submitted[word.id] ?? "";
    const isCorrect =
      normalizeAnswer(typedRaw) === normalizeAnswer(word.answer);
    if (isCorrect) correctWords++;

    answerRows.push({
      attemptId,
      wordId: word.id,
      submitted: typedRaw,
      isCorrect,
      usedHint: hinted.get(`${attemptId}_${word.id}`) ?? false,
    });
  }

  const totalWords = dbModule.words.length;
  const score = totalWords > 0 ? Math.round((correctWords / totalWords) * 100) : 0;
  const accuracy = score; // simplification as specified

  // ── Daily-challenge resolution (BUG 1) ────────────────────────────────────
  // Find the challenge this attempt qualifies for, if any, so we can (a) link
  // the attempt to it and (b) award its `rewardXp` exactly once.
  //
  // Rules:
  //   - challenge date must be TODAY in WIB (same clock the app uses elsewhere),
  //   - it must be active,
  //   - it must target the module being played,
  //   - a class-scoped challenge (`classId != null`) requires membership;
  //     a global challenge (`classId == null`) is open to everyone.
  //
  // `DailyChallenge.moduleId` is `@unique`, so at most one row can match per
  // module — no ambiguity. We fetch by moduleId to avoid a (date, classId)
  // composite-key dance and then filter in code.
  const today = todayWIB();
  const moduleChallenge = await prisma.dailyChallenge.findFirst({
    where: { moduleId: attempt.moduleId },
  });

  let qualifyingChallengeId: string | null = null;
  if (
    moduleChallenge &&
    moduleChallenge.isActive &&
    moduleChallenge.date === today
  ) {
    if (moduleChallenge.classId === null) {
      // Global challenge — open to all students.
      qualifyingChallengeId = moduleChallenge.id;
    } else {
      // Class-scoped challenge — the student must belong to that class.
      const membership = await prisma.classMember.findUnique({
        where: {
          classId_userId: {
            classId: moduleChallenge.classId,
            userId,
          },
        },
        select: { userId: true },
      });
      if (membership) qualifyingChallengeId = moduleChallenge.id;
    }
  }

  // ── Persist everything in one transaction ─────────────────────────────────
  // The first statement claims the attempt (IN_PROGRESS -> COMPLETED). Only one
  // concurrent submit can win; the loser throws, which rolls back and is mapped
  // to `fail`. Everything XP-related is read AFTER the claim (SQLite holds the
  // write lock for the rest of the tx), so a double submit awards exactly once.
  let outcome: { xpEarned: number; currentStreak: number; firstPass: boolean };
  try {
    outcome = await prisma.$transaction(async (tx) => {
      const claim = await tx.attempt.updateMany({
        where: { id: attemptId, userId, status: "IN_PROGRESS" },
        data: {
          status: "COMPLETED",
          completedAt: now,
          durationSec,
          score,
          accuracy,
          correctWords,
          challengeId: qualifyingChallengeId,
        },
      });
      if (claim.count === 0) throw new AttemptAlreadySubmitted();

      // Re-read after the claim: a hint granted after validateAttemptOwner must still count.
      const { hintsUsed } = await tx.attempt.findUniqueOrThrow({
        where: { id: attemptId },
        select: { hintsUsed: true },
      });

      const currentStats = await tx.userStats.findUnique({ where: { userId } });
      // XP + streak only on the first pass of this module (replays and fails earn none).
      const firstPass = await isFirstPass(tx, userId, dbModule.id, attemptId, score, dbModule.kkm);
      const progress = attemptProgress(firstPass, currentStats, {
        correctWords,
        totalWords,
        durationSec,
        hintsUsed,
      });
      const { currentStreak, bestStreak } = progress;

      // Challenge `rewardXp` is granted once per student per challenge, and only
      // for a real pass (score >= kkm, > 0). Repeat plays earn only normal XP.
      const awardBonus =
        qualifyingChallengeId !== null &&
        challengeRewardEarned(score, dbModule.kkm) &&
        !(await tx.challengeCompletion.findUnique({
          where: {
            challengeId_userId: { challengeId: qualifyingChallengeId, userId },
          },
          select: { challengeId: true },
        }));
      const xpEarned = progress.xp + (awardBonus ? (moduleChallenge?.rewardXp ?? 0) : 0);

      await tx.attempt.update({
        where: { id: attemptId },
        data: { xpEarned },
      });

      if (awardBonus && qualifyingChallengeId) {
        await tx.challengeCompletion.create({
          data: {
            challengeId: qualifyingChallengeId,
            userId,
            attemptId,
            completedAt: now,
          },
        });
      }

      // Upsert AttemptAnswer rows.
      // BUG 2 FIX: shared `${attemptId}_${wordId}` id (matches `useHint`), so a
      // hinted word keeps its single row. `usedHint` is preserved from the read
      // above on create, and LEFT UNTOUCHED on update (never reset to false).
      for (const row of answerRows) {
        await tx.attemptAnswer.upsert({
          where: { id: `${row.attemptId}_${row.wordId}` },
          create: {
            id: `${row.attemptId}_${row.wordId}`,
            attemptId: row.attemptId,
            wordId: row.wordId,
            submitted: row.submitted,
            isCorrect: row.isCorrect,
            usedHint: row.usedHint,
          },
          update: {
            submitted: row.submitted,
            isCorrect: row.isCorrect,
          },
        });
      }

      // modulesCompleted counts distinct modules passed: bump only on the first pass.
      const newlyPassed = firstPass ? 1 : 0;

      // Increment (never overwrite) so concurrent writers cannot lose XP.
      const stats = await tx.userStats.upsert({
        where: { userId },
        create: {
          userId,
          xp: xpEarned,
          level: xpForLevel(xpEarned),
          currentStreak,
          bestStreak,
          lastPlayedDate: progress.lastPlayedDate,
          modulesCompleted: newlyPassed,
        },
        update: {
          xp: { increment: xpEarned },
          currentStreak,
          bestStreak,
          lastPlayedDate: progress.lastPlayedDate,
          modulesCompleted: { increment: newlyPassed },
        },
      });
      const level = xpForLevel(stats.xp);
      if (level !== stats.level) {
        await tx.userStats.update({ where: { userId }, data: { level } });
      }

      return { xpEarned, currentStreak, firstPass };
    });
  } catch (err) {
    if (err instanceof AttemptAlreadySubmitted) {
      return fail("Percobaan ini sudah dikirim.");
    }
    throw err;
  }
  const { xpEarned, currentStreak, firstPass } = outcome;

  return {
    scorePercent: score,
    xpEarned,
    correctWords,
    totalWords,
    durationSec,
    passed: isPassed(score, dbModule.kkm),
    firstPass,
    streak: currentStreak,
    wordResults: scoreWords(dbModule.words, submitted),
  };
}

// ─── 4. abandonAttempt ───────────────────────────────────────────────────────

/** Mark an in-progress attempt as ABANDONED (e.g. user exits mid-game). */
export async function abandonAttempt(
  attemptId: string,
): Promise<{ ok: boolean }> {
  const session = await assertRole("STUDENT", "TEACHER", "ADMIN");
  const userId = session.user.id;

  await validateAttemptOwner(attemptId, userId);

  await prisma.attempt.update({
    where: { id: attemptId },
    data: { status: "ABANDONED" },
  });

  return { ok: true };
}
