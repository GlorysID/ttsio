import "server-only";

import { prisma } from "@/lib/db";
import { countStudents } from "@/features/portal/counts";
import { liveStreak } from "@/lib/dates";
import { classModuleWhere } from "@/features/modules/visibility";
import { isPassed } from "@/features/play/utils";
import type {
  ClassOption,
  ClassStudentStat,
  StudentModuleDetail,
  StudentRow,
  StudentsPageData,
} from "./types";

const DAY_MS = 86_400_000;

interface AttemptLite {
  moduleId: string;
  status: string;
  score: number | null;
  correctWords: number;
  totalWords: number;
  startedAt: Date;
  completedAt: Date | null;
}

interface ModuleLite {
  id: string;
  title: string;
  topic: string;
  kkm: number;
}

function daysSince(date: Date, now: number): number {
  return Math.max(0, Math.floor((now - date.getTime()) / DAY_MS));
}

/** Average of `score` (0 when there is no completed attempt). */
function avgScoreOf(attempts: AttemptLite[]): number {
  const completed = attempts.filter((a) => a.status === "COMPLETED");
  if (completed.length === 0) return 0;
  return Math.round(
    completed.reduce((sum, a) => sum + (a.score ?? 0), 0) / completed.length,
  );
}

export const STUDENTS_PER_PAGE = 25;

export interface StudentsQuery {
  q?: string;
  classId?: string;
  page?: number;
}

/** Filter (name/NISN, class) then slice one page. `page` is clamped into range. */
export function pageStudents(all: StudentRow[], { q = "", classId, page = 1 }: StudentsQuery) {
  const needle = q.trim().toLowerCase();
  const matched = all.filter(
    (s) =>
      (!classId || s.classIds.includes(classId)) &&
      (!needle || s.name.toLowerCase().includes(needle) || (s.nisn ?? "").toLowerCase().includes(needle)),
  );
  const pageCount = Math.max(1, Math.ceil(matched.length / STUDENTS_PER_PAGE));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (current - 1) * STUDENTS_PER_PAGE;
  return { rows: matched.slice(start, start + STUDENTS_PER_PAGE), total: matched.length, page: current, pageCount };
}

/** Mean accuracy of members of `classId` that have any (0 is treated as none). */
function classAccuracyOf(students: StudentRow[], classId: string): number | null {
  const accs = students.filter((s) => s.classIds.includes(classId) && s.perClass[classId]?.accuracy).map((s) => s.perClass[classId]!.accuracy);
  return accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;
}

/**
 * Read model for the teacher's "Siswa & Kelas" screen.
 *
 * Scoping: only classes taught by `teacherId` (admins see every class), and
 * completion/accuracy only counts modules actually assigned to those classes.
 */
export async function getStudentsPageData(
  teacherId: string,
  isAdmin: boolean,
  query: StudentsQuery = {},
): Promise<StudentsPageData> {
  const empty: StudentsPageData = {
    classes: [],
    students: [],
    total: 0,
    page: 1,
    pageCount: 1,
    classAccuracy: {},
    stats: { totalStudents: 0, avgCompletion: 0, totalXp: 0, needingAttention: 0 },
  };

  const classes = await prisma.class.findMany({
    where: isAdmin ? {} : { teacherId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      gradeLevel: true,
      joinCode: true,
      _count: { select: { members: true } },
    },
  });

  if (classes.length === 0) return empty;

  const classOptions: ClassOption[] = classes.map((c) => ({
    id: c.id,
    name: c.name,
    gradeLevel: c.gradeLevel,
    joinCode: c.joinCode,
    memberCount: c._count.members,
  }));

  const classIds = classOptions.map((c) => c.id);

  const memberships = await prisma.classMember.findMany({
    where: { classId: { in: classIds } },
    select: {
      classId: true,
      userId: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          nisn: true,
          gradeLevel: true,
          avatarColor: true,
        },
      },
    },
  });

  if (memberships.length === 0) {
    return { ...empty, classes: classOptions };
  }

  const studentIds = [...new Set(memberships.map((m) => m.userId))];

  const [classModules, modules, attempts, statsRows] = await Promise.all([
    Promise.all(
      classIds.map(async (classId) => ({
        classId,
        modules: await prisma.module.findMany({ where: classModuleWhere(classId), select: { id: true } }),
      })),
    ),
    prisma.module.findMany({
      select: { id: true, title: true, topic: true, kkm: true },
    }),
    prisma.attempt.findMany({
      where: { userId: { in: studentIds } },
      select: {
        userId: true,
        moduleId: true,
        classId: true,
        status: true,
        score: true,
        correctWords: true,
        totalWords: true,
        startedAt: true,
        completedAt: true,
      },
    }),
    prisma.userStats.findMany({
      where: { userId: { in: studentIds } },
      select: {
        userId: true,
        xp: true,
        currentStreak: true,
        lastPlayedDate: true,
      },
    }),
  ]);

  const moduleById = new Map<string, ModuleLite>(
    modules.map((m) => [m.id, m]),
  );

  // classId → assigned module ids
  const assignedByClass = new Map<string, Set<string>>();
  for (const a of classModules) assignedByClass.set(a.classId, new Set(a.modules.map((m) => m.id)));

  // userId → attempts
  const attemptsByUser = new Map<string, AttemptLite[]>();
  for (const a of attempts) {
    const list = attemptsByUser.get(a.userId) ?? [];
    list.push(a);
    attemptsByUser.set(a.userId, list);
  }

  const statsByUser = new Map(
    statsRows.map((s) => [s.userId, s] as const),
  );
  // userId → modules passed (best ≥ KKM), reused by the stat cards.
  const passedByUser = new Map<string, Set<string>>();

  // userId → classIds
  const classesByUser = new Map<string, Set<string>>();
  const userById = new Map<string, StudentRow>();
  for (const m of memberships) {
    const set = classesByUser.get(m.userId) ?? new Set<string>();
    set.add(m.classId);
    classesByUser.set(m.userId, set);

    if (!userById.has(m.userId)) {
      userById.set(m.userId, {
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        nisn: m.user.nisn,
        gradeLevel: m.user.gradeLevel,
        avatarColor: m.user.avatarColor,
        classIds: [],
        modulesCompleted: 0,
        totalXp: 0,
        streak: 0,
        accuracy: 0,
        completionRate: 0,
        lastAttemptDays: null,
        perClass: {},
        moduleDetails: [],
      });
    }
  }

  const now = Date.now();
  const students: StudentRow[] = [];

  for (const [userId, row] of userById) {
    const myClasses = [...(classesByUser.get(userId) ?? [])];
    const myAttempts = attemptsByUser.get(userId) ?? [];
    const stats = statsByUser.get(userId);

    // Modules assigned to any class this student belongs to.
    const assignedUnion = new Set<string>();
    for (const cid of myClasses) {
      for (const mid of assignedByClass.get(cid) ?? []) assignedUnion.add(mid);
    }

    // Completed = best COMPLETED score reaches the module's KKM.
    const bestByModule = new Map<string, number>();
    for (const a of myAttempts) {
      if (a.status === "COMPLETED") {
        bestByModule.set(a.moduleId, Math.max(bestByModule.get(a.moduleId) ?? 0, a.score ?? 0));
      }
    }
    const completedModules = new Set(
      [...bestByModule].filter(([mid, best]) => isPassed(best, moduleById.get(mid)?.kkm ?? 0)).map(([mid]) => mid),
    );

    passedByUser.set(userId, completedModules);
    const completedCount = [...assignedUnion].filter((mid) =>
      completedModules.has(mid),
    ).length;
    const completionRate =
      assignedUnion.size > 0
        ? Math.round((completedCount / assignedUnion.size) * 100)
        : 0;

    // Accuracy over completed attempts on assigned modules (word-weighted).
    const scopedCompleted = myAttempts.filter(
      (a) => a.status === "COMPLETED" && assignedUnion.has(a.moduleId),
    );
    const correct = scopedCompleted.reduce((s, a) => s + a.correctWords, 0);
    const total = scopedCompleted.reduce((s, a) => s + a.totalWords, 0);
    let accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    if (accuracy === 0 && scopedCompleted.length > 0) {
      accuracy = avgScoreOf(scopedCompleted);
    }

    // Per-class snapshot.
    const perClass: Record<string, ClassStudentStat> = {};
    for (const cid of myClasses) {
      const assigned = assignedByClass.get(cid) ?? new Set<string>();
      const done = [...assigned].filter((mid) => completedModules.has(mid)).length;
      const classCompleted = myAttempts.filter(
        (a) => a.status === "COMPLETED" && assigned.has(a.moduleId),
      );
      const cCorrect = classCompleted.reduce((s, a) => s + a.correctWords, 0);
      const cTotal = classCompleted.reduce((s, a) => s + a.totalWords, 0);
      perClass[cid] = {
        assigned: assigned.size,
        completed: done,
        rate: assigned.size > 0 ? Math.round((done / assigned.size) * 100) : 0,
        accuracy: cTotal > 0 ? Math.round((cCorrect / cTotal) * 100) : 0,
      };
    }

    // Last activity.
    let last: Date | null = null;
    for (const a of myAttempts) {
      const at = a.completedAt ?? a.startedAt;
      if (!last || at > last) last = at;
    }

    // Per-module detail for the "Detail" modal.
    const byModule = new Map<string, AttemptLite[]>();
    for (const a of myAttempts) {
      const list = byModule.get(a.moduleId) ?? [];
      list.push(a);
      byModule.set(a.moduleId, list);
    }
    const moduleDetails: StudentModuleDetail[] = [];
    for (const [moduleId, list] of byModule) {
      const meta = moduleById.get(moduleId);
      let lastAt: Date | null = null;
      for (const a of list) {
        const at = a.completedAt ?? a.startedAt;
        if (!lastAt || at > lastAt) lastAt = at;
      }
      moduleDetails.push({
        moduleId,
        title: meta?.title ?? "Modul",
        topic: meta?.topic ?? "",
        attempts: list.length,
        completed: list.filter((a) => a.status === "COMPLETED").length,
        avgScore: avgScoreOf(list),
        lastAt: lastAt ? lastAt.toISOString() : null,
      });
    }
    moduleDetails.sort((a, b) => {
      if (!a.lastAt) return 1;
      if (!b.lastAt) return -1;
      return b.lastAt.localeCompare(a.lastAt);
    });

    students.push({
      ...row,
      classIds: myClasses,
      modulesCompleted: completedCount,
      totalXp: stats?.xp ?? 0,
      streak: liveStreak(stats?.lastPlayedDate ?? null, stats?.currentStreak ?? 0),
      accuracy,
      completionRate,
      lastAttemptDays: last ? daysSince(last, now) : null,
      perClass,
      moduleDetails,
    });
  }

  students.sort((a, b) => a.name.localeCompare(b.name, "id"));

  // ── Stat cards ───────────────────────────────────────────────────────────────
  let expected = 0;
  let done = 0;
  for (const c of classOptions) {
    const members = memberships.filter((m) => m.classId === c.id);
    const assigned = assignedByClass.get(c.id) ?? new Set<string>();
    expected += assigned.size * members.length;
    for (const m of members) {
      const passed = passedByUser.get(m.userId);
      for (const mid of assigned) if (passed?.has(mid)) done++;
    }
  }

  const avgCompletion = expected > 0 ? Math.round((done / expected) * 100) : 0;
  const totalXp = students.reduce((s, st) => s + st.totalXp, 0);
  const needingAttention = students.filter(
    (st) =>
      st.lastAttemptDays === null ||
      st.lastAttemptDays > 3 ||
      st.completionRate < 50,
  ).length;

  // shortcut: every student's stats are still computed (batched, 4 queries) because the
  // stat cards need them; only one page of rows is sent to the client. Upgrade if classes pass ~1000 students.
  const paged = pageStudents(students, {
    ...query,
    classId: classIds.includes(query.classId ?? "") ? query.classId : undefined,
  });

  return {
    classes: classOptions,
    students: paged.rows,
    total: paged.total,
    page: paged.page,
    pageCount: paged.pageCount,
    classAccuracy: Object.fromEntries(classOptions.map((c) => [c.id, classAccuracyOf(students, c.id)])),
    stats: {
      totalStudents: countStudents(memberships),
      avgCompletion,
      totalXp,
      needingAttention,
    },
  };
}
