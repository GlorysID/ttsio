import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

/**
 * Edge middleware is initialized from the edge-safe config ONLY.
 * It must never import `@/auth` (which pulls in Prisma / bcrypt) or Prisma
 * itself, otherwise the Edge bundle breaks.
 */
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: [
    // Keep NextAuth's own API route, Next static assets and files with an
    // extension out of the middleware.
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.).*)",
  ],
};