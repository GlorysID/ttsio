import "server-only";

import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isStaff, type Role } from "@/lib/roles";

/**
 * Server-only auth helpers. Middleware is a first line of defence only;
 * Server Components and Server Actions must enforce access themselves.
 */

export async function getSession() {
  return auth();
}

/** Return the current session or redirect to the login page. */
export async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    redirect("/masuk");
  }
  return session;
}

/** Return the session if the user's role is allowed, else redirect to the user's own home. */
export async function requireRole(...roles: Role[]) {
  const session = await requireUser();
  const role = session.user.role;
  if (!roles.includes(role)) {
    // Staff with the wrong role stay in the portal; /beranda would bounce them back anyway.
    redirect(isStaff(role) ? "/portal" : "/beranda");
  }
  return session;
}

/**
 * Throw if the current user is not authenticated with one of `roles`.
 * Intended for Server Actions, which must not rely on middleware alone.
 */
export async function assertRole(...roles: Role[]) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("UNAUTHENTICATED");
  }
  if (!roles.includes(session.user.role)) {
    throw new Error("FORBIDDEN");
  }
  // Admin-only (mutating admin) actions: the JWT can be up to 5 minutes stale, so confirm against
  // the DB that a demoted or deleted admin is rejected now. Student/teacher paths skip this query.
  if (!roles.every((r) => r === "ADMIN")) return session;
  const stillAllowed = await prisma.user.count({
    where: { id: session.user.id, role: { in: roles } },
  });
  if (!stillAllowed) {
    throw new Error("FORBIDDEN");
  }
  return session;
}