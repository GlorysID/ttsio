import "server-only";

import { prisma } from "@/lib/db";
import { activeModuleWhere, countStudents } from "./counts";
import type { Prisma } from "@/generated/prisma/client";

export type OverviewPeriod = "minggu" | "bulan" | "semua";

const PERIOD_DAYS: Record<OverviewPeriod, number | null> = {
  minggu: 7,
  bulan: 30,
  semua: null,
};

export interface OverviewParams {
  classId?: string;
  period: OverviewPeriod;
}

export interface OverviewData {
  classes: { id: string; name: string }[];
  kpi: {
    activeStudents: number;
    registeredStudents: number;
    avgScore: number;
    completionRate: number;
    avgSolveSec: number;
    attempts: number;
  };
  activity: {
    id: string;
    studentName: string;
    moduleTitle: string;
    score: number | null;
    at: Date;
  }[];
}

/** Read-only monitoring numbers for the teacher overview (admins see all). */
export async function getOverviewData(
  teacherId: string,
  isAdmin: boolean,
  { classId, period }: OverviewParams,
): Promise<OverviewData> {
  const classes = await prisma.class.findMany({
    where: isAdmin ? {} : { teacherId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  const modules = await prisma.module.findMany({
    where: activeModuleWhere(teacherId, isAdmin),
    select: { id: true, title: true },
  });

  const selected = classes.find((c) => c.id === classId);
  const classIds = selected ? [selected.id] : classes.map((c) => c.id);
  const members = classIds.length
    ? await prisma.classMember.findMany({
        where: { classId: { in: classIds } },
        select: { userId: true },
      })
    : [];
  const studentIds = [...new Set(members.map((m) => m.userId))];

  const days = PERIOD_DAYS[period];
  const where: Prisma.AttemptWhereInput = {
    userId: { in: studentIds },
    moduleId: { in: modules.map((m) => m.id) },
    ...(days ? { startedAt: { gte: new Date(Date.now() - days * 86_400_000) } } : {}),
  };

  const attempts = studentIds.length
    ? await prisma.attempt.findMany({
        where,
        orderBy: { startedAt: "desc" },
        select: {
          id: true,
          userId: true,
          moduleId: true,
          status: true,
          score: true,
          durationSec: true,
          completedAt: true,
          startedAt: true,
          user: { select: { name: true } },
        },
      })
    : [];

  const completed = attempts.filter((a) => a.status === "COMPLETED");
  const avg = (xs: number[]) =>
    xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : 0;

  const moduleMap = new Map(modules.map((m) => [m.id, m]));

  const activity = completed
    .slice(0, 6)
    .map((a) => ({
      id: a.id,
      studentName: a.user.name ?? "Siswa",
      moduleTitle: moduleMap.get(a.moduleId)?.title ?? "Modul",
      score: a.score,
      at: a.completedAt ?? a.startedAt,
    }));

  return {
    classes,
    kpi: {
      activeStudents: new Set(attempts.map((a) => a.userId)).size,
      registeredStudents: countStudents(members),
      avgScore: avg(completed.map((a) => a.score ?? 0)),
      completionRate: attempts.length
        ? Math.round((completed.length / attempts.length) * 100)
        : 0,
      avgSolveSec: avg(
        completed.flatMap((a) => (a.durationSec ? [a.durationSec] : [])),
      ),
      attempts: attempts.length,
    },
    activity,
  };
}
