"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";

/** Result shape consumed by `useActionState` in the settings forms. */
export interface ProfileActionState {
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

/** Flattens a ZodError into `field -> first message` for `useActionState`. */
function toFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

const profileSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  avatarColor: z
    .string()
    .regex(HEX_COLOR, "Pilih warna avatar yang valid"),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
    newPassword: z.string().min(8, "Password baru minimal 8 karakter"),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi password tidak cocok",
  });

/**
 * Update the signed-in student's display name and avatar colour.
 * Self-service only — any authenticated user may call it for their own row.
 */
export async function updateProfile(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await requireUser();

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    avatarColor: formData.get("avatarColor"),
  });

  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error) };
  }

  const color = parsed.data.avatarColor.toUpperCase();

  await prisma.user.update({
    where: { id: session.user.id },
    data: { name: parsed.data.name, avatarColor: color },
  });

  revalidatePath("/pengaturan");
  revalidatePath("/peringkat");

  return { message: "Profil berhasil diperbarui." };
}

/** Change the signed-in user's password after verifying the current one. */
export async function changePassword(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await requireUser();

  const parsed = passwordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error) };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  });

  if (!user) {
    return { error: "Akun tidak ditemukan." };
  }

  const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!valid) {
    return { fieldErrors: { currentPassword: "Password saat ini salah" } };
  }

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    return {
      fieldErrors: { newPassword: "Password baru harus berbeda dari yang lama" },
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.user.update({
    where: { id: session.user.id },
    data: { passwordHash },
  });

  return { message: "Password berhasil diubah." };
}
