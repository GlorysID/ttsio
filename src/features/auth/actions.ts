"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { z } from "zod";

import { signIn, signOut } from "@/auth";
import { getUserRoleRedirect } from "@/auth.config";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export interface AuthActionState {
  error?: string;
  /** Echoed back so the email field survives React's post-action form reset. */
  email?: string;
  fieldErrors?: Record<string, string>;
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  email: z.email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  // Self-registration on the public /daftar page is STUDENT-only. Any other
  // value (including TEACHER or ADMIN) is rejected; privileged accounts are
  // provisioned by an administrator / invite flow, never from public input.
  role: z.literal("STUDENT").default("STUDENT"),
  // Seed codes are uppercase (e.g. "VIIA-2026"), so trim + uppercase matches them.
  joinCode: z.string().trim().toUpperCase().min(1, "Kode kelas wajib diisi"),
});

const loginSchema = z.object({
  email: z.email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

/** Converts a ZodError into a `field -> message` map for `useActionState`. */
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

const TOO_MANY = "Terlalu banyak percobaan. Coba lagi sebentar lagi.";

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}

export async function registerUser(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  // Per-IP only, generous: a whole classroom may share one school NAT.
  if (!rateLimit(`register:${await clientIp()}`, 60, 60_000)) return { error: TOO_MANY };

  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
    joinCode: formData.get("joinCode") ?? "",
  });

  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error) };
  }

  const { name, password, joinCode } = parsed.data;
  const role = "STUDENT" as const;
  const email = parsed.data.email.toLowerCase();

  const cls = await prisma.class.findUnique({ where: { joinCode }, select: { id: true } });
  if (!cls) {
    return { fieldErrors: { joinCode: "Kode kelas tidak ditemukan. Minta kode ke guru kamu." } };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { fieldErrors: { email: "Email sudah terdaftar" } };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      stats: { create: {} },
      memberships: { create: { classId: cls.id } },
    },
  });

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: getUserRoleRedirect(role),
    });
  } catch (error) {
    // `signIn` throws a redirect on success; re-throw it. Only genuine auth
    // failures should surface a message.
    if (error instanceof AuthError) {
      return { error: "Pendaftaran berhasil, tetapi gagal masuk otomatis. Silakan masuk." };
    }
    throw error;
  }

  return {};
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  // Brute force is per IP+email (10/min); the per-IP cap (100/min) only stops floods from one NAT.
  const rawEmail = String(formData.get("email") ?? "");
  const ip = await clientIp();
  const emailKey = rawEmail.trim().toLowerCase();
  if (
    !rateLimit(`login-ip:${ip}`, 100, 60_000) ||
    !rateLimit(`login:${ip}:${emailKey}`, 10, 60_000)
  ) {
    return { error: TOO_MANY, email: rawEmail };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error) };
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirectTo: getUserRoleRedirect(user?.role as "STUDENT" | "TEACHER" | "ADMIN" | undefined),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email atau password salah", email };
    }
    throw error;
  }

  return {};
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}