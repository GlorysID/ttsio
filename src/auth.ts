import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { authConfig } from "@/auth.config";
import { refreshJwt } from "@/lib/auth-refresh";
import { prisma } from "@/lib/db";

/**
 * Node-runtime Auth.js instance.
 *
 * NOTE: no `PrismaAdapter` is attached. Credentials + `strategy: "jwt"` is
 * fully supported without an adapter, and the project schema intentionally
 * omits the Auth.js tables (`Account`, `Session`, `VerificationToken`), so
 * an adapter would force schema changes for no benefit.
 */

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  session: { strategy: "jwt" },
  callbacks: {
    ...authConfig.callbacks,
    // Node-only override: the edge middleware keeps the DB-free callback from authConfig.
    async jwt(params) {
      const token = await authConfig.callbacks!.jwt!(params);
      if (!token) return null;
      // Fresh sign-in: stamp now; later requests re-check the DB every 5 minutes.
      if (params.user) return { ...token, checkedAt: Date.now() };
      return refreshJwt(token);
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({
          where: { email: email.toLowerCase() },
        });
        if (!user || !user.passwordHash) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role as "STUDENT" | "TEACHER" | "ADMIN",
          avatarColor: user.avatarColor,
          gradeLevel: user.gradeLevel,
        };
      },
    }),
  ],
});