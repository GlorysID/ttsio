"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

import { fail, type ActionFail } from "@/lib/action-result";
import { assertRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { generateJoinCode, generateTempPassword } from "@/features/classes/utils";
import { CreateClassSchema, CreateTeacherSchema } from "./schema";

/** Same brand palette the seed uses for `User.avatarColor`. */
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

const NO_ACCESS = "Kamu tidak punya akses.";

async function isAdmin(): Promise<boolean> {
  try {
    await assertRole("ADMIN");
    return true;
  } catch {
    return false;
  }
}

function message(error: { issues: { message: string }[] }): string {
  return error.issues.map((i) => i.message).join(", ");
}

export async function createTeacher(input: {
  name: string;
  email: string;
}): Promise<{ ok: true; teacherId: string; tempPassword: string } | ActionFail> {
  if (!(await isAdmin())) return fail(NO_ACCESS);

  const parsed = CreateTeacherSchema.safeParse(input);
  if (!parsed.success) return fail(`Data tidak valid: ${message(parsed.error)}`);
  const { name, email } = parsed.data;

  if (await prisma.user.findUnique({ where: { email } })) return fail("Email sudah terdaftar.");

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);
  let teacher: { id: string };
  try {
    teacher = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: "TEACHER",
        avatarColor: AVATAR_COLORS[email.length % AVATAR_COLORS.length],
      },
    });
  } catch (e) {
    // Lost a race with another create of the same email.
    if ((e as { code?: string }).code === "P2002") return fail("Email sudah terdaftar.");
    throw e;
  }

  revalidatePath("/portal/guru-kelas");
  return { ok: true, teacherId: teacher.id, tempPassword };
}

export async function createClass(input: {
  name: string;
  gradeLevel: string;
  teacherId: string;
}): Promise<{ ok: true; classId: string; joinCode: string } | ActionFail> {
  if (!(await isAdmin())) return fail(NO_ACCESS);

  const parsed = CreateClassSchema.safeParse(input);
  if (!parsed.success) return fail(`Data tidak valid: ${message(parsed.error)}`);
  const { name, gradeLevel, teacherId } = parsed.data;

  const teacher = await prisma.user.findUnique({ where: { id: teacherId } });
  if (!teacher || teacher.role !== "TEACHER") return fail("Guru tidak ditemukan.");

  for (let attempt = 0; attempt < 5; attempt++) {
    const joinCode = generateJoinCode();
    let created;
    try {
      created = await prisma.class.create({
        data: { name, gradeLevel, teacherId, joinCode },
      });
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") throw e;
      continue;
    }
    revalidatePath("/portal/guru-kelas");
    revalidatePath("/portal/siswa");
    revalidatePath("/beranda");
    return { ok: true, classId: created.id, joinCode };
  }
  return fail("Gagal membuat kode kelas. Coba lagi.");
}
