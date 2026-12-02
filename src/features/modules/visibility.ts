import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { todayWIB } from "@/lib/dates";

// Single source of truth for which modules a student may see: published
// modules authored by a teacher of one of their classes, or by an admin.
// Derived from relations, so there is nothing to keep in sync.

/** Modules visible to this student (class teacher's or admin's, PUBLISHED). */
export function studentModuleWhere(userId: string): Prisma.ModuleWhereInput {
  return {
    status: "PUBLISHED",
    OR: [
      { createdBy: { classesTaught: { some: { members: { some: { userId } } } } } },
      { createdBy: { role: "ADMIN" } },
    ],
  };
}

/** Modules visible to the members of this class (its teacher's or admin's, PUBLISHED). */
export function classModuleWhere(classId: string): Prisma.ModuleWhereInput {
  return {
    status: "PUBLISHED",
    OR: [{ createdBy: { classesTaught: { some: { id: classId } } } }, { createdBy: { role: "ADMIN" } }],
  };
}

/**
 * Visible to the student, or the module of today's active daily challenge
 * they may play (same `date === today` predicate as the list and the reward). A challenge is global (classId null) or scoped to one of the student's
 * classes; a challenge for another class grants nothing. Drafts never play.
 * `DailyChallenge.moduleId` is @unique, so at most one row matches.
 */
export async function canStudentPlay(userId: string, moduleId: string): Promise<boolean> {
  const visible = await prisma.module.count({ where: { id: moduleId, ...studentModuleWhere(userId) } });
  if (visible > 0) return true;

  const memberships = await prisma.classMember.findMany({ where: { userId }, select: { classId: true } });
  const challenge = await prisma.dailyChallenge.findFirst({
    where: { moduleId, isActive: true, date: todayWIB(), module: { status: "PUBLISHED" } },
    select: { classId: true },
  });
  return (
    challenge !== null &&
    (challenge.classId === null || memberships.some((m) => m.classId === challenge.classId))
  );
}
