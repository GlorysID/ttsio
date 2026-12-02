"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

import { assertRole, getSession } from "@/lib/auth-guards";
import { isStaff } from "@/lib/roles";
import { prisma } from "@/lib/db";
import { fail, type ActionFail } from "@/lib/action-result";
import { generateJoinCode, generateTempPassword } from "./utils";
import { AddStudentSchema, type AddStudentInput } from "./schema";

/** Same brand palette used by the seed for `User.avatarColor`. */
const AVATAR_COLORS = [
  "#F05D38",
  "#0A7D75",
  "#F7B500",
  "#8B5CF6",
  "#06B6D4",
  "#E11D48",
  "#059669",
  "#DE4C27",
];

function message(error: { issues: { message: string }[] }): string {
  return error.issues.map((i) => i.message).join(", ");
}

export interface AddStudentResult {
  ok: true;
  studentId: string;
  reused: boolean;
  /** Plain temp password, only present when a new account was created. */
  tempPassword?: string;
}

/**
 * Add a student to one of the teacher's classes.
 *
 * - Creates the `User` (role STUDENT) when the email is unknown, together with
 *   a fresh `UserStats` row.
 * - Always creates the `ClassMember` link.
 * - Ownership: the target class must be taught by the caller (admins bypass).
 */
export async function addStudentToClass(
  input: AddStudentInput,
): Promise<AddStudentResult | ActionFail> {
  const session = await assertRole("TEACHER", "ADMIN");
  const isAdmin = session.user.role === "ADMIN";

  const parsed = AddStudentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(`Data tidak valid: ${message(parsed.error)}`);
  }

  const { classId, name, nisn, gradeLevel } = parsed.data;
  const email = parsed.data.email.trim().toLowerCase();

  const klass = await prisma.class.findUnique({ where: { id: classId } });
  if (!klass) return fail("Kelas tidak ditemukan.");
  if (!isAdmin && klass.teacherId !== session.user.id) {
    return fail("Akses ditolak — bukan kelas Anda.");
  }

  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail && existingEmail.role !== "STUDENT") {
    return fail("Email ini sudah dipakai akun guru/admin.");
  }

  if (nisn) {
    const existingNisn = await prisma.user.findUnique({ where: { nisn } });
    if (existingNisn && existingNisn.id !== existingEmail?.id) {
      return fail(`NISN ${nisn} sudah terdaftar atas nama ${existingNisn.name}.`);
    }
  }

  let userId: string;
  let reused = false;
  let tempPassword: string | undefined;

  if (existingEmail) {
    userId = existingEmail.id;
    reused = true;
    const membership = await prisma.classMember.findUnique({
      where: { classId_userId: { classId, userId } },
    });
    if (membership) {
      return fail(`${existingEmail.name.trim()} sudah terdaftar di kelas ini.`);
    }
    await prisma.classMember.create({ data: { classId, userId } });
  } else {
    tempPassword = generateTempPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 10);
    // One transaction: a failed membership must not leave a user whose temp password is lost.
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          name: name.trim(),
          role: "STUDENT",
          nisn: nisn ?? null,
          gradeLevel: gradeLevel ?? klass.gradeLevel,
          avatarColor: AVATAR_COLORS[email.length % AVATAR_COLORS.length],
          preferences: { addedBy: session.user.email },
        },
      });
      await tx.userStats.create({ data: { userId: user.id } });
      await tx.classMember.create({ data: { classId, userId: user.id } });
      return user;
    });
    userId = created.id;
  }

  revalidatePath("/portal/siswa");
  return { ok: true, studentId: userId, reused, tempPassword };
}

/**
 * Replace a class's join code with a fresh random one; the old code stops
 * working immediately. Owner teacher or admin only.
 */
export async function regenerateJoinCode(
  classId: string,
): Promise<{ ok: true; joinCode: string } | ActionFail> {
  const session = await getSession();
  const role = session?.user?.role;
  if (!session?.user || !isStaff(role)) {
    return fail("Kamu tidak punya akses ke kelas ini.");
  }

  if (typeof classId !== "string" || !classId.trim()) return fail("Kelas tidak ditemukan.");

  const klass = await prisma.class.findUnique({ where: { id: classId } });
  // Same message for missing and not-owned so a teacher can't probe class ids.
  if (!klass || (role !== "ADMIN" && klass.teacherId !== session.user.id)) {
    return fail("Kelas tidak ditemukan.");
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const joinCode = generateJoinCode();
    try {
      await prisma.class.update({ where: { id: classId }, data: { joinCode } });
      revalidatePath("/portal/siswa");
      return { ok: true, joinCode };
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "P2025") return fail("Kelas tidak ditemukan.");
      if (code !== "P2002") throw e;
    }
  }
  return fail("Gagal membuat kode baru. Coba lagi.");
}
