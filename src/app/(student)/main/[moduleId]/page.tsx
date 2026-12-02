import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-guards";
import { checkPlayAccess } from "@/features/play/queries";
import { isModuleLockedFor } from "@/features/student/queries";
import { StartAttemptGate } from "@/components/crossword/StartAttemptGate";

interface PageProps {
  params: Promise<{ moduleId: string }>;
}

/**
 * Real play page — RSC.
 *
 * BUG 5 FIX: this page no longer calls the `startAttempt` server action during
 * render (that created an `Attempt` on every render/prefetch, leaking orphan
 * IN_PROGRESS rows). Instead:
 *   1. `checkPlayAccess` — a pure read — validates published/assigned access
 *      and returns module metadata (or a not-found reason).
 *   2. `StartAttemptGate` (client) creates the attempt ONCE on mount, off the
 *      render path, then renders the board.
 *
 * Answers still never cross the boundary: metadata carries only clue text +
 * geometry (via `toClientLayout`), and the attempt payload is sanitised the
 * same way `startAttempt` always was.
 */
export default async function PlayModulePage({ params }: PageProps) {
  const { moduleId } = await params;

  const session = await requireUser();

  const access = await checkPlayAccess(moduleId, session.user.id);

  if (access.reason !== "OK" || !access.module) {
    // Not found / unpublished / not assigned → uniform 404 (matches the old
    // startAttempt throw handling).
    notFound();
  }

  // Locked levels are not playable by URL either (no notice pattern exists: plain redirect).
  if (await isModuleLockedFor(session.user.id, session.user.role, moduleId)) redirect("/peta-level");

  const mod = access.module;

  return (
    <StartAttemptGate
      moduleId={mod.id}
      moduleTitle={mod.title}
    />
  );
}
