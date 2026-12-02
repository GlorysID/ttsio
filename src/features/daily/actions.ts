"use server";

import { revalidatePath } from "next/cache";

import { assertRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { fail, type ActionFail } from "@/lib/action-result";
import {
  CancelChallengeSchema,
  ScheduleChallengeSchema,
  ToggleChallengeSchema,
  type CancelChallengeInput,
  type ScheduleChallengeInput,
  type ToggleChallengeInput,
} from "./schema";

const DAY_MS = 86_400_000;
const MODULE_SCHEDULED = "Modul ini sudah dijadwalkan sebagai tantangan.";
const DATE_TAKEN = "Tanggal ini sudah dipakai tantangan lain.";

function zodMessage(error: { issues: { message: string }[] }): string {
  return error.issues.map((i) => i.message).join(", ");
}

interface Actor {
  id: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
}

/** A teacher may only manage challenges whose module they own (class-scoped challenges are never created). */
async function assertCanManage(
  actor: Actor,
  challengeId: string,
): Promise<{ ok: true; moduleId: string; date: string } | ActionFail> {
  const challenge = await prisma.dailyChallenge.findUnique({
    where: { id: challengeId },
    select: {
      id: true,
      date: true,
      moduleId: true,
      module: { select: { createdById: true } },
    },
  });
  if (!challenge) return fail("Tantangan tidak ditemukan.");

  if (actor.role !== "ADMIN") {
    if (challenge.module.createdById !== actor.id) {
      return fail("Akses ditolak — tantangan ini dibuat oleh guru lain.");
    }
  }

  return { ok: true, moduleId: challenge.moduleId, date: challenge.date };
}

/**
 * Create or reschedule the **global** (classId = null) daily challenge for a
 * given date. Upsert key: `[date, classId]`.
 */
export async function scheduleDailyChallenge(
  input: ScheduleChallengeInput,
): Promise<{ ok: true; challengeId: string } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");
  const actor: Actor = { id: session.user.id, role: session.user.role };

  const parsed = ScheduleChallengeSchema.safeParse(input);
  if (!parsed.success) {
    return fail(`Data tidak valid: ${zodMessage(parsed.error)}`);
  }

  const { date, moduleId, rewardXp } = parsed.data;
  const title = parsed.data.title?.trim() || undefined;

  const mod = await prisma.module.findUnique({ where: { id: moduleId } });
  if (!mod) return fail("Modul tidak ditemukan.");
  if (mod.status !== "PUBLISHED") {
    return fail("Hanya modul berstatus terbit yang bisa dijadwalkan.");
  }
  if (actor.role !== "ADMIN" && mod.createdById !== actor.id) {
    return fail("Akses ditolak — bukan modul Anda.");
  }

  const start = new Date(`${date}T00:00:00.000+07:00`);
  if (Number.isNaN(start.getTime())) return fail("Tanggal tidak valid.");
  const expiresAt = new Date(start.getTime() + DAY_MS);

  const finalTitle = title ?? `Tantangan Harian — ${mod.title}`;

  // One transaction: the findFirst-then-write pair is not atomic otherwise (SQLite does
  // not enforce @@unique([date, classId]) for a null classId) and the adapter serializes it.
  const result = await prisma
    .$transaction(async (tx) => {
      const existing = await tx.dailyChallenge.findFirst({
        where: { date, classId: null },
        select: { id: true, module: { select: { createdById: true } } },
      });
      // Ownership goes by the scheduled module's owner (DailyChallenge has no createdById).
      if (existing && actor.role !== "ADMIN" && existing.module.createdById !== actor.id) {
        return fail(DATE_TAKEN);
      }

      // `DailyChallenge.moduleId` is @unique: one module, one challenge ever. Only the
      // global row we are about to update may already hold this module.
      const taken = await tx.dailyChallenge.findFirst({
        where: { moduleId },
        select: { id: true, date: true },
      });
      if (taken && taken.id !== existing?.id) {
        return fail(`Modul ini sudah dipakai tantangan pada ${taken.date}.`);
      }

      const data = { title: finalTitle, moduleId, rewardXp, publishAt: start, expiresAt, isActive: true };
      if (existing) {
        await tx.dailyChallenge.update({ where: { id: existing.id }, data });
        return { ok: true as const, challengeId: existing.id };
      }
      const created = await tx.dailyChallenge.create({ data: { ...data, date, classId: null } });
      return { ok: true as const, challengeId: created.id };
    })
    .catch((e: { code?: string; meta?: { target?: unknown } }) => {
      // Only `moduleId @unique` can fire here (date uniqueness is checked above).
      if (e?.code === "P2002" && JSON.stringify(e.meta?.target ?? "").includes("moduleId")) {
        return fail(MODULE_SCHEDULED);
      }
      throw e;
    });
  if (!result.ok) return result;
  const challengeId = result.challengeId;

  revalidatePath("/portal/tantangan");
  return { ok: true, challengeId };
}

/** Pause / resume a challenge (isActive = not paused). */
export async function toggleDailyChallenge(
  input: ToggleChallengeInput,
): Promise<{ ok: true; active: boolean } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");
  const actor: Actor = { id: session.user.id, role: session.user.role };

  const parsed = ToggleChallengeSchema.safeParse(input);
  if (!parsed.success) {
    return fail(`Data tidak valid: ${zodMessage(parsed.error)}`);
  }

  const managed = await assertCanManage(actor, parsed.data.id);
  if (!managed.ok) return managed;

  await prisma.dailyChallenge.update({
    where: { id: parsed.data.id },
    data: { isActive: parsed.data.active },
  });

  revalidatePath("/portal/tantangan");
  return { ok: true, active: parsed.data.active };
}

/** Cancel (delete) a scheduled challenge. */
export async function cancelDailyChallenge(
  input: CancelChallengeInput,
): Promise<{ ok: true } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");
  const actor: Actor = { id: session.user.id, role: session.user.role };

  const parsed = CancelChallengeSchema.safeParse(input);
  if (!parsed.success) {
    return fail(`Data tidak valid: ${zodMessage(parsed.error)}`);
  }

  const managed = await assertCanManage(actor, parsed.data.id);
  if (!managed.ok) return managed;

  await prisma.dailyChallenge.delete({ where: { id: parsed.data.id } });

  revalidatePath("/portal/tantangan");
  return { ok: true };
}
