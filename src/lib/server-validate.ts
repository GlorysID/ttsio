import "server-only";

import { prisma } from "@/lib/db";

/**
 * Fetch an Attempt from the DB, assert it belongs to `userId`, and assert it
 * is still IN_PROGRESS.  Throws a plain Error (caught by Server Action
 * error boundaries) if either assertion fails.
 *
 * Returns the full Attempt row so callers don't need to re-fetch.
 */
export async function validateAttemptOwner(attemptId: string, userId: string) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
  });

  if (!attempt) {
    throw new Error("ATTEMPT_NOT_FOUND");
  }
  if (attempt.userId !== userId) {
    throw new Error("FORBIDDEN");
  }
  if (attempt.status !== "IN_PROGRESS") {
    throw new Error("ATTEMPT_ALREADY_CLOSED");
  }

  return attempt;
}
