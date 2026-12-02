import "server-only";

import { prisma } from "@/lib/db";
import { pickTodayChallenge } from "@/features/daily/utils";
import { levelProgress, liveStreak, todayWIB, xpForLevel } from "@/lib/dates";
import { isPassed } from "@/features/play/utils";
import { studentModuleWhere } from "@/features/modules/visibility";
import { isModuleLocked } from "./utils";
import { isStaff } from "@/lib/roles";

export type NodeStatus = "done" | "current" | "locked";

export interface StudentModule {
  id: string;
  title: string;
  subject: string;
  category: string | null;
  topic: string;
  difficulty: string;
  kkm: number;
  /** Best completed score (%), null when never completed. */
  bestScore: number | null;
  /** done = best >= KKM; first undone = current; the rest = locked. */
  status: NodeStatus;
}

export interface TodayChallenge {
  id: string;
  title: string;
  moduleId: string;
  moduleTitle: string;
  subject: string;
  rewardXp: number;
  done: boolean;
}

export interface ShellStats {
  level: number;
  streak: number;
  xpCurrent: number;
  xpMax: number;
}

/** UserStats mapped to the shape the AppShell topbar needs (safe defaults). */
export async function getShellStats(userId: string) {
  // Name/avatar come from the DB: the JWT keeps the values from sign-in time.
  const [s, u] = await Promise.all([
    prisma.userStats.findUnique({ where: { userId } }),
    prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
  ]);
  const xp = s?.xp ?? 0;
  const { level, current, needed } = levelProgress(xp, s?.level ?? xpForLevel(xp));
  const shell: ShellStats = {
    level,
    streak: liveStreak(s?.lastPlayedDate ?? null, s?.currentStreak ?? 0),
    xpCurrent: current,
    xpMax: needed,
  };
  return {
    shell,
    raw: s,
    name: u?.name ?? "Siswa",
  };
}

/**
 * Modules visible to the student (see `studentModuleWhere`, oldest first) with best score + lock status. The lock/KKM rule lives here so every
 * screen agrees: done = best >= KKM, first undone = current, rest = locked.
 */
export async function getStudentModules(userId: string): Promise<StudentModule[]> {
  const modules = await prisma.module.findMany({
    where: studentModuleWhere(userId),
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, title: true, subject: true, category: true, topic: true, difficulty: true, kkm: true },
  });

  const attempts = modules.length
    ? await prisma.attempt.findMany({
        where: { userId, moduleId: { in: modules.map((m) => m.id) }, status: "COMPLETED" },
        select: { moduleId: true, score: true },
      })
    : [];
  const best = new Map<string, number>();
  for (const a of attempts) {
    if ((a.score ?? 0) > (best.get(a.moduleId) ?? -1)) best.set(a.moduleId, a.score ?? 0);
  }

  let foundCurrent = false;
  return modules.map((m) => {
    const bestScore = best.get(m.id) ?? null;
    let status: NodeStatus;
    if (isPassed(bestScore, m.kkm)) status = "done";
    else if (!foundCurrent) {
      status = "current";
      foundCurrent = true;
    } else status = "locked";
    return {
      id: m.id,
      title: m.title,
      subject: m.subject,
      category: m.category,
      topic: m.topic,
      difficulty: m.difficulty,
      kkm: m.kkm,
      bestScore,
      status,
    };
  });
}

/** Today's active challenge visible to this student (global or own class). */
export async function getTodayChallenge(userId: string): Promise<TodayChallenge | null> {
  const memberships = await prisma.classMember.findMany({
    where: { userId },
    select: { classId: true },
  });
  const today = todayWIB();
  const classIds = memberships.map((m) => m.classId);
  const rows = await prisma.dailyChallenge.findMany({
    where: {
      isActive: true,
      date: today,
      module: { status: "PUBLISHED" },
      OR: [{ classId: null }, { classId: { in: classIds } }],
    },
    include: { module: { select: { title: true, subject: true } } },
  });
  const c = pickTodayChallenge(rows, today, classIds);
  if (!c) return null;
  const done = await prisma.challengeCompletion.findUnique({
    where: { challengeId_userId: { challengeId: c.id, userId } },
    select: { completedAt: true },
  });
  return {
    id: c.id,
    title: c.title,
    moduleId: c.moduleId,
    moduleTitle: c.module.title,
    subject: c.module.subject,
    rewardXp: c.rewardXp,
    done: done !== null,
  };
}

/**
 * Modules of ALL of today's active challenges this student may play (global or
 * own class): the same set `canStudentPlay` and the bonus accept, not just the one picked for display.
 */
export async function getTodayChallengeModuleIds(userId: string): Promise<string[]> {
  const memberships = await prisma.classMember.findMany({ where: { userId }, select: { classId: true } });
  const rows = await prisma.dailyChallenge.findMany({
    where: {
      isActive: true,
      date: todayWIB(),
      module: { status: "PUBLISHED" },
      OR: [{ classId: null }, { classId: { in: memberships.map((m) => m.classId) } }],
    },
    select: { moduleId: true },
  });
  return rows.map((r) => r.moduleId);
}

/** Server-side lock gate (see `isModuleLocked`); used by the play page, `startAttempt` and `submitAttempt`. */
export async function isModuleLockedFor(userId: string, role: string, moduleId: string): Promise<boolean> {
  if (isStaff(role)) return false;
  const [modules, challengeIds] = await Promise.all([getStudentModules(userId), getTodayChallengeModuleIds(userId)]);
  return isModuleLocked(role, modules, moduleId, challengeIds);
}

/** Most recently played assigned module id (any attempt status), if any. */
export async function getLastPlayedModuleId(userId: string, moduleIds: string[]) {
  if (!moduleIds.length) return null;
  const a = await prisma.attempt.findFirst({
    where: { userId, moduleId: { in: moduleIds } },
    orderBy: { startedAt: "desc" },
    select: { moduleId: true },
  });
  return a?.moduleId ?? null;
}
