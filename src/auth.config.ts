import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";
import { isStaff, type Role } from "@/lib/roles";

/* ------------------------------------------------------------------ *
 * Path rules (pure + testable, edge-safe: no Prisma / Node imports)
 * ------------------------------------------------------------------ */

/** Exact paths that never require authentication. */
export const PUBLIC_PATHS = ["/", "/masuk", "/daftar", "/api/auth"] as const;

/** Path prefixes that require an authenticated user. */
export const PROTECTED_PATHS = [
  "/beranda",
  "/peta-level",
  "/main",
  "/peringkat",
  "/pengaturan",
] as const;

/** Path prefixes that require a TEACHER or ADMIN role. */
export const STAFF_PATHS = ["/portal"] as const;

export type AccessDecision =
  | { type: "allow" }
  | { type: "require-login" }
  | { type: "require-role"; roles: Role[] };

/** A path matches when it equals `base` or sits underneath it. */
function matchesPath(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** Static assets are always allowed through so pages can render. */
function isStaticAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname.startsWith("/icon") ||
    /\.[^/]+$/.test(pathname)
  );
}

/**
 * Resolve the access requirement for a request path.
 *
 * Order matters: static assets and public paths short-circuit before the
 * protected/staff rules, and any unknown path is left to the page itself.
 */
export function getPathAccess(pathname: string): AccessDecision {
  if (isStaticAsset(pathname)) return { type: "allow" };

  if (PUBLIC_PATHS.some((p) => matchesPath(pathname, p))) {
    return { type: "allow" };
  }

  if (STAFF_PATHS.some((p) => matchesPath(pathname, p))) {
    return { type: "require-role", roles: ["TEACHER", "ADMIN"] };
  }

  if (PROTECTED_PATHS.some((p) => matchesPath(pathname, p))) {
    return { type: "require-login" };
  }

  return { type: "allow" };
}

/** Consistent post-login destination for a role. */
export function getUserRoleRedirect(role?: Role | null): string {
  return isStaff(role) ? "/portal" : "/beranda";
}

/* ------------------------------------------------------------------ *
 * Edge-safe NextAuth config
 * ------------------------------------------------------------------ */

export const authConfig: NextAuthConfig = {
  // Needed for `next start` / self-hosted deploys (Auth.js rejects unknown hosts otherwise).
  trustHost: true,
  pages: {
    signIn: "/masuk",
  },
  // Providers are added in `auth.ts` (Node runtime). Keeping this array empty
  // lets middleware initialize NextAuth without touching the database.
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.avatarColor = user.avatarColor ?? null;
        token.gradeLevel = user.gradeLevel ?? null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.role = token.role ?? "STUDENT";
        session.user.avatarColor = token.avatarColor ?? null;
        session.user.gradeLevel = token.gradeLevel ?? null;
      }
      return session;
    },
    authorized({ auth, request }) {
      const decision = getPathAccess(request.nextUrl.pathname);

      if (decision.type === "allow") return true;

      if (!auth?.user) {
        const url = request.nextUrl.clone();
        url.pathname = "/masuk";
        url.search = "";
        url.searchParams.set("callbackUrl", request.nextUrl.pathname);
        return NextResponse.redirect(url);
      }

      if (decision.type === "require-role") {
        if (!decision.roles.includes(auth.user.role)) {
          const url = request.nextUrl.clone();
          url.pathname = "/beranda";
          url.search = "";
          return NextResponse.redirect(url);
        }
      }

      return true;
    },
  },
};