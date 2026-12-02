"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { assertRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { fail, type ActionFail } from "@/lib/action-result";
import { canManageModule } from "@/features/modules/utils";

/**
 * Extra module settings that the shared `updateModule` action does not cover
 * (it only owns title/description/subject/gradeLevel/difficulty/layout/words).
 *
 * Kept next to the edit screen it serves so `src/features/modules/**` stays
 * untouched.
 */
const ModuleSettingsSchema = z.object({
  kkm: z.number().int("KKM harus bilangan bulat").min(0, "KKM minimal 0").max(100, "KKM maksimal 100"),
});

export type ModuleSettingsInput = z.infer<typeof ModuleSettingsSchema>;

function zodMessage(error: { issues: { message: string }[] }): string {
  return error.issues.map((i) => i.message).join(", ");
}

/** Persist KKM for a module owned by the caller. */
export async function updateModuleSettings(
  moduleId: string,
  input: ModuleSettingsInput,
): Promise<{ ok: true } | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");

  const parsed = ModuleSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return fail(`Data tidak valid: ${zodMessage(parsed.error)}`);
  }

  const mod = await prisma.module.findUnique({
    where: { id: moduleId },
    select: { id: true, createdById: true, status: true, kkm: true },
  });
  if (!mod) return fail("Modul tidak ditemukan.");
  if (!canManageModule(session.user, mod)) return fail("Akses ditolak.");

  // KKM is locked while published (like grid and words); an unchanged value is a no-op save.
  if (mod.status === "PUBLISHED" && parsed.data.kkm !== mod.kkm) {
    return fail("Kembalikan modul ke draf dulu untuk mengubah KKM.");
  }

  await prisma.module.update({
    where: { id: moduleId },
    data: {
      kkm: parsed.data.kkm,
    },
  });

  revalidatePath("/portal/modul");
  revalidatePath(`/portal/modul/${moduleId}`);
  return { ok: true };
}
