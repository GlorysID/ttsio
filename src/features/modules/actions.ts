"use server";

import { revalidatePath } from "next/cache";
import { assertRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { fail, type ActionFail } from "@/lib/action-result";
import type { Prisma } from "@/generated/prisma/client";
import { generateLayout, normalizeAnswer, validateLayout } from "@/lib/crossword";
import {
  SaveDraftModuleSchema,
  UpdateModuleSchema,
  type SaveDraftModuleInput,
  type LayoutData,
  type UpdateModuleInput,
} from "./schema";
import { canManageModule, diffWords, findUnplacedWords } from "./utils";

interface WordRow {
  id?: string;
  answer: string;
  display: string;
  clue: string;
  direction: string;
  row: number;
  col: number;
  number: number;
  source: string;
}

/**
 * Sync a module's words in place: rows keep their id (so AttemptAnswer.wordId
 * of in-flight attempts still matches), new ones are created, removed ones are
 * deleted. Rows without an id inherit the id of a stored word with the same
 * normalized answer. AttemptAnswer.wordId has no FK, so deleting a word never
 * blocks; answers for removed words are simply no longer scored.
 */
async function syncWords(tx: Prisma.TransactionClient, moduleId: string, rows: WordRow[]) {
  const existing = await tx.word.findMany({ where: { moduleId }, select: { id: true, answer: true } });
  const claimed = new Set(rows.flatMap((r) => (r.id ? [r.id] : [])));
  const pool = new Map<string, string[]>();
  for (const e of existing) {
    if (claimed.has(e.id)) continue;
    const k = normalizeAnswer(e.answer);
    pool.set(k, [...(pool.get(k) ?? []), e.id]);
  }
  const keyed = rows.map((r) => (r.id ? r : { ...r, id: pool.get(normalizeAnswer(r.answer))?.shift() }));
  const { toUpdate, toCreate, toDeleteIds } = diffWords(existing.map((e) => e.id), keyed);

  await tx.word.deleteMany({ where: { id: { in: toDeleteIds } } });
  // Park kept words on unique negative rows first so moving/swapping positions
  // cannot trip @@unique([moduleId, row, col, direction]) mid-transaction.
  for (const [i, w] of toUpdate.entries()) {
    await tx.word.update({ where: { id: w.id }, data: { row: -(i + 1), col: 0 } });
  }
  for (const { id, ...data } of toUpdate) await tx.word.update({ where: { id }, data });
  if (toCreate.length > 0) {
    await tx.word.createMany({ data: toCreate.map((w) => ({ ...w, id: undefined, moduleId })) });
  }
}

// ─── Save Draft ────────────────────────────────────────────────────────────────

const PUBLISHED_LOCK_MSG = "Kembalikan modul ke draf dulu untuk mengubah grid atau kata.";

export async function saveDraftModule(
  data: SaveDraftModuleInput,
): Promise<{ ok: true; moduleId: string } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");
  const parsed = SaveDraftModuleSchema.safeParse(data);
  if (!parsed.success) {
    return fail("Data tidak valid: " + parsed.error.message);
  }

  const { title, description, subject, gradeLevel, topic, difficulty, category, kkm, timeLimitSec, layout, words } =
    parsed.data;

  const mod = await prisma.module.create({
    data: {
      title,
      description: description ?? null,
      subject,
      gradeLevel,
      topic,
      difficulty,
      category: category ?? null,
      kkm: kkm ?? 75,
      timeLimitSec: timeLimitSec ?? null,
      status: "DRAFT",
      gridWidth: layout.width,
      gridHeight: layout.height,
      layoutJson: JSON.stringify(layout),
      createdById: session.user.id,
      words: {
        create: words.map((w) => ({
          answer: w.answer,
          display: w.display ?? w.answer,
          clue: w.clue,
          direction: w.direction,
          row: w.row,
          col: w.col,
          number: w.number,
          source: w.source ?? "AI",
        })),
      },
    },
  });

  revalidatePath("/portal/modul");
  return { ok: true, moduleId: mod.id };
}

// ─── Publish ───────────────────────────────────────────────────────────────────

/** Publishing makes the module visible to students (see visibility.ts). */
export async function publishModule(
  moduleId: string,
): Promise<{ ok: true } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");

  const mod = await prisma.module.findUnique({
    where: { id: moduleId },
    include: { words: { select: { id: true, answer: true } } },
  });
  if (!mod) return fail("Modul tidak ditemukan.");
  if (!canManageModule(session.user, mod)) return fail("Akses ditolak.");

  // Guard: a module must have a playable, coherent grid before it can be
  // scheduled as a challenge or played by students.
  if (mod.words.length < 3) {
    return fail(
      "Modul harus memiliki minimal 3 kata sebelum dapat diterbitkan.",
    );
  }

  let layout: unknown;
  try {
    layout = JSON.parse(mod.layoutJson);
  } catch {
    return fail(
      "Susunan grid modul tidak valid (layoutJson rusak). Susun ulang grid sebelum menerbitkan.",
    );
  }

  const check = validateLayout(layout as Parameters<typeof validateLayout>[0]);
  if (!check.valid) {
    return fail(
      "Susunan grid modul tidak valid sehingga modul tidak dapat diterbitkan: " +
        check.errors.slice(0, 3).join("; "),
    );
  }

  const unplaced = findUnplacedWords(mod.words, layout as LayoutData);
  if (unplaced.length > 0) {
    return fail(`${unplaced.length} kata belum masuk grid. Susun ulang grid sebelum publish.`);
  }

  await prisma.module.update({
    where: { id: moduleId },
    data: { status: "PUBLISHED", publishedAt: new Date() },
  });

  revalidatePath("/portal/modul");
  revalidatePath(`/portal/modul/${moduleId}`);
  revalidatePath("/beranda");
  revalidatePath("/peta-level");
  return { ok: true };
}

// ─── Update ────────────────────────────────────────────────────────────────────

/** Back to DRAFT: students stop seeing it (visibility requires PUBLISHED); attempts and XP stay. */
export async function unpublishModule(moduleId: string): Promise<{ ok: true } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");
  const mod = await prisma.module.findUnique({ where: { id: moduleId } });
  if (!mod) return fail("Modul tidak ditemukan.");
  if (!canManageModule(session.user, mod)) return fail("Akses ditolak.");

  await prisma.module.update({ where: { id: moduleId }, data: { status: "DRAFT" } });

  revalidatePath("/portal/modul");
  revalidatePath(`/portal/modul/${moduleId}`);
  revalidatePath("/beranda");
  revalidatePath("/peta-level");
  return { ok: true };
}

export async function updateModule(
  moduleId: string,
  data: UpdateModuleInput,
): Promise<{ ok: true } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");
  const parsed = UpdateModuleSchema.safeParse(data);
  if (!parsed.success) return fail("Data tidak valid: " + parsed.error.message);

  const mod = await prisma.module.findUnique({ where: { id: moduleId } });
  if (!mod) return fail("Modul tidak ditemukan.");
  if (!canManageModule(session.user, mod)) return fail("Akses ditolak.");

  const { title, description, subject, gradeLevel, difficulty, layout, words } = parsed.data;
  if (mod.status === "PUBLISHED" && (layout || words)) return fail(PUBLISHED_LOCK_MSG);

  const fields = {
    ...(title !== undefined && { title }),
    ...(description !== undefined && { description }),
    ...(subject !== undefined && { subject }),
    ...(gradeLevel !== undefined && { gradeLevel }),
    ...(difficulty !== undefined && { difficulty }),
  };

  try {
    if (layout && words) {
      await prisma.$transaction(async (tx) => {
        await syncWords(
          tx,
          moduleId,
          words.map((w) => ({ ...w, display: w.display ?? w.answer, source: w.source ?? "MANUAL" })),
        );
        await tx.module.update({
          where: { id: moduleId },
          data: {
            ...fields,
            gridWidth: layout.width,
            gridHeight: layout.height,
            layoutJson: JSON.stringify(layout),
          },
        });
      });
    } else {
      await prisma.module.update({ where: { id: moduleId }, data: fields });
    }
  } catch (error) {
    console.error("updateModule gagal:", error);
    return fail("Gagal menyimpan modul.");
  }

  revalidatePath("/portal/modul");
  revalidatePath("/beranda");
  revalidatePath(`/portal/modul/${moduleId}`);
  return { ok: true };
}

// ─── Delete ────────────────────────────────────────────────────────────────────

export async function deleteModule(
  moduleId: string,
): Promise<{ ok: true } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");

  const mod = await prisma.module.findUnique({ where: { id: moduleId } });
  if (!mod) return fail("Modul tidak ditemukan.");
  if (!canManageModule(session.user, mod)) return fail("Akses ditolak.");

  try {
    // The `Attempt.module` and `DailyChallenge.module` relations are
    // `ON DELETE RESTRICT` (schema is frozen), so a play module cannot be
    // deleted without first clearing its dependent rows. Do it explicitly,
    // in FK order, inside a single transaction so a partial failure rolls
    // back atomically.
    await prisma.$transaction(async (tx) => {
      const attempts = await tx.attempt.findMany({
        where: { moduleId },
        select: { id: true },
      });
      const attemptIds = attempts.map((a) => a.id);

      // 1. Answers + challenge completions that reference those attempts.
      if (attemptIds.length > 0) {
        await tx.attemptAnswer.deleteMany({
          where: { attemptId: { in: attemptIds } },
        });
        await tx.challengeCompletion.deleteMany({
          where: { attemptId: { in: attemptIds } },
        });
      }

      // 2. Any daily challenge built on this module (+ its completions).
      const challenges = await tx.dailyChallenge.findMany({
        where: { moduleId },
        select: { id: true },
      });
      const challengeIds = challenges.map((c) => c.id);
      if (challengeIds.length > 0) {
        await tx.challengeCompletion.deleteMany({
          where: { challengeId: { in: challengeIds } },
        });
        await tx.dailyChallenge.deleteMany({
          where: { id: { in: challengeIds } },
        });
      }

      // 3. The attempts themselves (this is the RESTRICT that used to crash).
      await tx.attempt.deleteMany({ where: { moduleId } });

      // 4. Word already cascades, but delete explicitly so the order stays
      //    obvious and future schema changes cannot surprise us.
      await tx.word.deleteMany({ where: { moduleId } });

      // 5. The module.
      await tx.module.delete({ where: { id: moduleId } });
    });
  } catch (error) {
    console.error("deleteModule gagal:", error);
    return fail(
      "Gagal menghapus modul. Silakan coba lagi beberapa saat lagi.",
    );
  }

  revalidatePath("/portal/modul");
  return { ok: true };
}

// ─── Regenerate Grid ───────────────────────────────────────────────────────────

export async function regenerateGrid(
  moduleId: string,
  seed?: number,
): Promise<
  | ActionFail
  | {
      ok: true;
      layout: object;
      /** Answers the builder could not place (kept, not deleted). */
      unplaced: string[];
      /** How many pre-existing word rows were preserved as unplaced. */
      preservedCount: number;
      /** Warnings emitted by the crossword builder. */
      warnings: string[];
    }
> {
  const session = await assertRole("TEACHER", "ADMIN");

  const mod = await prisma.module.findUnique({
    where: { id: moduleId },
    include: { words: true },
  });
  if (!mod) return fail("Modul tidak ditemukan.");
  if (!canManageModule(session.user, mod)) return fail("Akses ditolak.");
  if (mod.status === "PUBLISHED") return fail(PUBLISHED_LOCK_MSG);

  const wordInputs = mod.words.map((w) => ({
    // display (e.g. "Kuala Lumpur") is what the generator keeps as the human form
    answer: w.display ?? w.answer,
    clue: w.clue ?? undefined,
  }));

  const layout = generateLayout(wordInputs, {
    seed: seed ?? Date.now() % 1000,
    maxRetries: 60,
    allowUnplaced: true,
  });

  // Minimum guard: refuse to persist a grid that is too small to be playable
  // (mirrors the client-side `< 3` check in ModuleEditClient).
  if (layout.words.length < 3) {
    return fail(
      "Grid tidak dapat disusun: kurang dari 3 kata berhasil ditempatkan. " +
        "Periksa kembali jawaban (panjang 3–15 huruf, tanpa angka) lalu coba lagi.",
    );
  }

  // Words the generator could not place are preserved (NOT deleted) so the
  // teacher does not silently lose them. They are re-inserted alongside the
  // placed words with synthetic, collision-free coordinates (they are not part
  // of the playable grid and are labelled as such), and can be fixed or removed
  // explicitly in the editor.
  const unplacedIds = new Set(
    layout.unplaced.map((u) => normalizeAnswer(u.answer)),
  );
  // De-dupe: an answer may appear more than once if the old list did.
  const seenPreserved = new Set<string>();
  const preservedWords = mod.words
    .filter((w) => unplacedIds.has(normalizeAnswer(w.answer)))
    .filter((w) => {
      const key = normalizeAnswer(w.answer);
      if (seenPreserved.has(key)) return false;
      seenPreserved.add(key);
      return true;
    });

  // Reserve coordinates already used by placed words to satisfy the
  // @@unique([moduleId, row, col, direction]) constraint.
  const usedKeys = new Set(
    layout.words.map((w) => `${w.row},${w.col},${w.direction}`),
  );
  let syntheticRow = layout.height + 2;
  const preservedRows = preservedWords.map((w) => {
    let row = syntheticRow;
    const col = 0;
    const direction = w.direction.toLowerCase() === "down" ? "down" : "across";
    while (usedKeys.has(`${row},${col},${direction}`) || usedKeys.has(`${row},${col},across`) || usedKeys.has(`${row},${col},down`)) {
      row++;
    }
    usedKeys.add(`${row},${col},across`);
    usedKeys.add(`${row},${col},down`);
    syntheticRow = row + 2;
    return {
      id: w.id,
      answer: w.answer,
      display: w.display ?? w.answer,
      clue: w.clue ?? "",
      direction,
      row,
      col,
      number: w.number,
      source: "MANUAL" as const,
    };
  });

  // Sync in place so students' in-flight attempts keep matching word ids.
  try {
    await prisma.$transaction(async (tx) => {
      await syncWords(tx, moduleId, [
        ...layout.words.map((w) => ({
          answer: w.answer,
          display: w.display,
          clue: w.clue ?? "",
          direction: w.direction,
          row: w.row,
          col: w.col,
          number: w.number,
          source: "MANUAL",
        })),
        ...preservedRows,
      ]);
      await tx.module.update({
        where: { id: moduleId },
        data: {
          gridWidth: layout.width,
          gridHeight: layout.height,
          layoutJson: JSON.stringify(layout),
        },
      });
    });
  } catch (error) {
    console.error("regenerateGrid gagal:", error);
    return fail("Gagal menyimpan modul.");
  }

  revalidatePath(`/portal/modul/${moduleId}`);
  return {
    ok: true,
    layout,
    unplaced: layout.unplaced.map((u) => u.answer),
    preservedCount: preservedRows.length,
    warnings: layout.warnings,
  };
}
