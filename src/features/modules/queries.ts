import "server-only";

import { prisma } from "@/lib/db";
import { isPassed } from "@/features/play/utils";

// ─── List teacher modules ──────────────────────────────────────────────────────

export async function listTeacherModules(teacherId: string, isAdmin: boolean) {
  // "Siswa Selesai" counts only students in this teacher's classes.
  // Admin has no classes and sees every module, so no filter.
  const members = isAdmin
    ? []
    : await prisma.classMember.findMany({ where: { class: { teacherId } }, select: { userId: true } });
  const mine = new Set(members.map((m) => m.userId));
  const modules = await prisma.module.findMany({
    where: isAdmin ? {} : { createdById: teacherId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      subject: true,
      gradeLevel: true,
      difficulty: true,
      status: true,
      topic: true,
      description: true,
      kkm: true,
      createdAt: true,
      publishedAt: true,
      createdBy: { select: { role: true, classesTaught: { select: { name: true }, orderBy: { name: "asc" } } } },
      _count: {
        select: {
          words: true,
          attempts: true,
        },
      },
    },
  });

  // One grouped query instead of loading every attempt row of every module.
  const groups = modules.length
    ? await prisma.attempt.groupBy({
        by: ["moduleId", "userId"],
        where: { moduleId: { in: modules.map((m) => m.id) }, status: "COMPLETED" },
        _count: { _all: true },
        _max: { score: true },
        _sum: { accuracy: true },
      })
    : [];
  const byModule = new Map<string, typeof groups>();
  for (const g of groups) byModule.set(g.moduleId, [...(byModule.get(g.moduleId) ?? []), g]);

  return modules.map((m) => {
    const rows = byModule.get(m.id) ?? [];
    const doneCount = rows.reduce((s, g) => s + g._count._all, 0);
    const accSum = rows.reduce((s, g) => s + (g._sum.accuracy ?? 0), 0);
    const passers = rows.filter((g) => isPassed(g._max.score ?? 0, m.kkm) && (isAdmin || mine.has(g.userId)));
    return {
    id: m.id,
    title: m.title,
    subject: m.subject,
    gradeLevel: m.gradeLevel,
    difficulty: m.difficulty,
    status: m.status,
    topic: m.topic,
    createdAt: m.createdAt,
    publishedAt: m.publishedAt,
    description: m.description,
    visibleTo:
      m.createdBy.role === "ADMIN"
        ? "Semua kelas"
        : m.createdBy.classesTaught.map((c) => c.name).join(", ") || "Belum ada kelas",
    wordCount: m._count.words,
    attemptCount: m._count.attempts,
    studentsDone: passers.length,
    completionRate: m._count.attempts ? Math.round((doneCount / m._count.attempts) * 100) : null,
    avgAccuracy: doneCount ? Math.round(accSum / doneCount) : null,
  };
  });
}

export type TeacherModuleListItem = Awaited<
  ReturnType<typeof listTeacherModules>
>[number];

// ─── Get module for edit ───────────────────────────────────────────────────────

export async function getModuleForEdit(moduleId: string, teacherId: string) {
  const mod = await prisma.module.findUnique({
    where: { id: moduleId },
    include: {
      words: {
        orderBy: [{ number: "asc" }],
      },
    },
  });

  if (!mod || mod.createdById !== teacherId) return null;
  return mod;
}

export type ModuleForEdit = NonNullable<
  Awaited<ReturnType<typeof getModuleForEdit>>
>;
