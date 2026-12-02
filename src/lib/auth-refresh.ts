import type { JWT } from "next-auth/jwt";

import { prisma } from "@/lib/db";
import type { Role } from "@/lib/roles";

/** A user is re-validated against the DB at most this often. */
export const JWT_RECHECK_MS = 5 * 60 * 1000;

type Identity = { role: Role; name: string | null; avatarColor: string | null };

// shortcut: per-process cache, single instance only; move to a shared store if scaled out.
// Needed because a Server Component's auth() cannot persist the refreshed cookie, so the
// token's own `checkedAt` alone would re-query the DB on every call after 5 minutes.
const lastCheck = new Map<string, { at: number; user: Identity | null }>();

export function clearRefreshCache() {
  lastCheck.clear();
}

/**
 * Re-reads role/name/avatar from the DB at most once per 5 minutes per user.
 * Returns null (signs the user out) when the user no longer exists.
 */
export async function refreshJwt(token: JWT, now = Date.now()): Promise<JWT | null> {
  const id = token.id;
  if (!id) return token;

  const cached = lastCheck.get(id);
  if (cached && now - cached.at < JWT_RECHECK_MS) {
    return cached.user ? { ...token, ...cached.user, checkedAt: cached.at } : null;
  }
  if (token.checkedAt && now - token.checkedAt < JWT_RECHECK_MS) return token;

  try {
    const row = await prisma.user.findUnique({
      where: { id },
      select: { role: true, name: true, avatarColor: true },
    });
    const user = row && { role: row.role as Role, name: row.name, avatarColor: row.avatarColor };
    lastCheck.set(id, { at: now, user });
    return user ? { ...token, ...user, checkedAt: now } : null;
  } catch {
    // A DB hiccup must not log valid users out; the next request retries.
    return token;
  }
}
