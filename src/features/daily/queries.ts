import "server-only";

import { prisma } from "@/lib/db";
import { todayWIB } from "@/lib/dates";
import type {
  DailyChallengesPageData,
  DailyChallengeRow,
  SchedulableModule,
} from "./types";

/**
 * Read model for the teacher's "Tantangan Harian" screen.
 *
 * Scoping notes:
 * - Challenges with `classId == null` are **global** (platform-wide) rows, so
 *   every teacher may see them — that is what keeps "tantangan hari ini"
 *   consistent across the school. Mutations still require ownership of the
 *   underlying module (see `daily/actions.ts`).
 * - Class-scoped challenges are only visible to the class teacher.
 * - The scheduler offers only modules authored by this teacher (published).
 */
export async function getDailyChallengesPageData(
  teacherId: string,
  isAdmin: boolean,
): Promise<DailyChallengesPageData> {
  const today = todayWIB();

  const ownedClasses = await prisma.class.findMany({
    where: isAdmin ? {} : { teacherId },
    select: { id: true },
  });
  const ownedClassIds = ownedClasses.map((c) => c.id);

  const [challenges, publishedModules] = await Promise.all([
    prisma.dailyChallenge.findMany({
      where: isAdmin ? {} : { OR: [{ classId: null }, { classId: { in: ownedClassIds } }] },
      orderBy: [{ date: "desc" }],
      select: {
        id: true,
        date: true,
        title: true,
        rewardXp: true,
        isActive: true,
        classId: true,
        module: {
          select: { id: true, title: true, subject: true, createdById: true },
        },
        _count: { select: { completions: true } },
      },
    }),
    prisma.module.findMany({
      where: {
        status: "PUBLISHED",
        ...(isAdmin ? {} : { createdById: teacherId }),
      },
      orderBy: [{ createdAt: "desc" }],
      select: { id: true, title: true, subject: true, gradeLevel: true },
    }),
  ]);

  // Modules already bound to a challenge cannot be scheduled again
  // (`DailyChallenge.moduleId` is @unique).
  const used = await prisma.dailyChallenge.findMany({
    select: { moduleId: true, date: true },
  });
  const usedByDate = new Map(used.map((u) => [u.moduleId, u.date]));

  const modules: SchedulableModule[] = publishedModules
    .filter((m) => !usedByDate.has(m.id))
    .map((m) => ({
      id: m.id,
      title: m.title,
      subject: m.subject,
      gradeLevel: m.gradeLevel,
    }));

  const rows: DailyChallengeRow[] = challenges.map((c) => ({
    id: c.id,
    date: c.date,
    title: c.title,
    rewardXp: c.rewardXp,
    isActive: c.isActive,
    isToday: c.date === today,
    moduleId: c.module.id,
    moduleTitle: c.module.title,
    moduleSubject: c.module.subject,
    completionCount: c._count.completions,
    canManage:
      isAdmin ||
      c.module.createdById === teacherId ||
      (c.classId !== null && ownedClassIds.includes(c.classId)),
  }));

  const studentCount = await prisma.classMember.count({
    where: { classId: { in: ownedClassIds } },
  });

  // Today's solvers (top 5 by score, then fastest) + mean solve time.
  const todayRow = challenges.find((c) => c.date === today && c.isActive);
  let topSolvers: DailyChallengesPageData["topSolvers"] = [];
  let avgSolveSec: number | null = null;
  if (todayRow) {
    const done = await prisma.challengeCompletion.findMany({
      where: { challengeId: todayRow.id },
      select: { attemptId: true, user: { select: { name: true } } },
    });
    const attempts = await prisma.attempt.findMany({
      where: { id: { in: done.map((d) => d.attemptId) } },
      select: { id: true, score: true, durationSec: true },
    });
    const byId = new Map(attempts.map((a) => [a.id, a]));
    const solvers = done.map((d) => ({
      name: d.user.name ?? "Siswa",
      score: byId.get(d.attemptId)?.score ?? null,
      durationSec: byId.get(d.attemptId)?.durationSec ?? null,
    }));
    topSolvers = solvers
      .sort(
        (a, b) =>
          (b.score ?? 0) - (a.score ?? 0) ||
          (a.durationSec ?? Infinity) - (b.durationSec ?? Infinity),
      )
      .slice(0, 5);
    const times = solvers.flatMap((s) => (s.durationSec ? [s.durationSec] : []));
    avgSolveSec = times.length
      ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
      : null;
  }

  return {
    studentCount,
    topSolvers,
    avgSolveSec,
    challenges: rows,
    modules,
    today,
    totalCompletions: rows.reduce((s, r) => s + r.completionCount, 0),
  };
}
