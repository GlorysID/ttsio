import "server-only";

import { prisma } from "@/lib/db";
import { activeModuleWhere, countStudents } from "@/features/portal/counts";
import { isPassed } from "@/features/play/utils";

/* ------------------------------------------------------------------ *
 * Types
 * ------------------------------------------------------------------ */

export interface WeeklyPoint {
  /** Monday of the week, `YYYY-MM-DD`. */
  key: string;
  /** Short human label, e.g. "7 Sep". */
  label: string;
  avgScore: number;
  /** 0–100 — share of students in scope who submitted a completed attempt. */
  participation: number;
  attempts: number;
}

export type ClassStatus = "Sangat Baik" | "Optimal" | "Perlu Perhatian";

export interface ClassComparisonRow {
  classId: string;
  name: string;
  gradeLevel: string;
  students: number;
  /** Distinct (student, module) pairs passed (best ≥ KKM) on modules the class can see. */
  modulesDone: number;
  avgScore: number;
  /** 0–100 */
  participation: number;
  status: ClassStatus;
}

export interface TopicMasteryRow {
  topic: string;
  subject: string;
  /** Σ correctWords ÷ Σ totalWords × 100 */
  accuracy: number;
  correctWords: number;
  totalWords: number;
  attempts: number;
  moduleCount: number;
}

export interface ReportData {
  weekly: WeeklyPoint[];
  classes: ClassComparisonRow[];
  topics: TopicMasteryRow[];
  /** Topics below the 75% KKM, worst first. */
  remedial: TopicMasteryRow[];
  totals: {
    attempts: number;
    avgScore: number;
    participation: number;
    totalStudents: number;
    modules: number;
    remedialCount: number;
  };
}

/* ------------------------------------------------------------------ *
 * Date helpers (WIB + ISO-week bucketing done in JS)
 * ------------------------------------------------------------------ */

const DAY_MS = 86_400_000;
const WEEK_COUNT = 6;

const wibDayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const labelFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** `YYYY-MM-DD` in Asia/Jakarta. */
function wibDay(date: Date): string {
  return wibDayFormat.format(date);
}

/** Monday (`YYYY-MM-DD`) of the week containing the given WIB date. */
function mondayOf(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  const back = (dt.getUTCDay() + 6) % 7; // Mon = 0 … Sun = 6
  dt.setUTCDate(dt.getUTCDate() - back);
  return dt.toISOString().slice(0, 10);
}

function labelFor(ymd: string): string {
  return labelFormat.format(new Date(`${ymd}T00:00:00Z`));
}

/** The `WEEK_COUNT` Monday keys ending with the current week (oldest first). */
function recentWeekKeys(now: Date): string[] {
  const thisMonday = mondayOf(wibDay(now));
  const [y, m, d] = thisMonday.split("-").map(Number);
  const base = Date.UTC(y!, m! - 1, d!);
  return Array.from({ length: WEEK_COUNT }, (_, i) => {
    const offset = (WEEK_COUNT - 1 - i) * 7 * DAY_MS;
    return new Date(base - offset).toISOString().slice(0, 10);
  });
}

function statusFor(avgScore: number): ClassStatus {
  if (avgScore >= 90) return "Sangat Baik";
  if (avgScore >= 80) return "Optimal";
  return "Perlu Perhatian";
}

/* ------------------------------------------------------------------ *
 * Query
 * ------------------------------------------------------------------ */

interface CompletedAttempt {
  userId: string;
  classId: string | null;
  moduleId: string;
  score: number | null;
  correctWords: number;
  totalWords: number;
  completedAt: Date | null;
}

/**
 * Aggregated teaching report for one teacher (admins see everything).
 *
 * READ-ONLY: this module intentionally exposes no mutations.
 *
 * Attempt scope = completed attempts by class members on modules visible to
 * their class (same rule as `classModuleWhere`: published, authored by the
 * class's teacher or an admin). `attempt.classId` is never used for scope.
 */
export async function getReportData(
  teacherId: string,
  isAdmin: boolean,
): Promise<ReportData> {
  const now = new Date();

  const [classes, modules] = await Promise.all([
    prisma.class.findMany({
      where: isAdmin ? {} : { teacherId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, gradeLevel: true, teacherId: true },
    }),
    prisma.module.findMany({
      where: activeModuleWhere(teacherId, isAdmin),
      select: {
        id: true,
        topic: true,
        subject: true,
        kkm: true,
        status: true,
        createdById: true,
        createdBy: { select: { role: true } },
      },
    }),
  ]);

  const classIds = classes.map((c) => c.id);
  const moduleIds = modules.map((m) => m.id);
  const moduleMeta = new Map(modules.map((m) => [m.id, m]));
  const visibleToClass = (c: { teacherId: string }, moduleId: string) => {
    const m = moduleMeta.get(moduleId);
    return !!m && m.status === "PUBLISHED" && (m.createdById === c.teacherId || m.createdBy.role === "ADMIN");
  };

  const [memberships, attempts] = await Promise.all([
    prisma.classMember.findMany({
      where: { classId: { in: classIds } },
      select: { classId: true, userId: true },
    }),
    moduleIds.length > 0
      ? prisma.attempt.findMany({
          where: { status: "COMPLETED", moduleId: { in: moduleIds } },
          select: {
            userId: true,
            classId: true,
            moduleId: true,
            score: true,
            correctWords: true,
            totalWords: true,
            completedAt: true,
          },
        })
      : Promise.resolve([] as CompletedAttempt[]),
  ]);

  const scopedStudents = [...new Set(memberships.map((m) => m.userId))];
  const totalStudents = countStudents(memberships);
  const studentSet = new Set(scopedStudents);

  const classById = new Map(classes.map((c) => [c.id, c]));
  const membersByClass = new Map<string, string[]>();
  const classesByUser = new Map<string, string[]>();
  for (const m of memberships) {
    membersByClass.set(m.classId, [...(membersByClass.get(m.classId) ?? []), m.userId]);
    classesByUser.set(m.userId, [...(classesByUser.get(m.userId) ?? []), m.classId]);
  }

  // Only attempts by a student in scope on a module visible to one of their classes.
  const inScope = attempts.filter(
    (a) =>
      studentSet.has(a.userId) &&
      (classesByUser.get(a.userId) ?? []).some((cid) => visibleToClass(classById.get(cid)!, a.moduleId)),
  );

  /* ── Weekly trend (last 6 ISO-ish weeks) ────────────────────────────── */
  const weekKeys = recentWeekKeys(now);
  const weekIndex = new Map(weekKeys.map((k, i) => [k, i]));

  const weekly: WeeklyPoint[] = weekKeys.map((key) => ({
    key,
    label: labelFor(key),
    avgScore: 0,
    participation: 0,
    attempts: 0,
  }));

  const perWeekStudents: Set<string>[] = weekKeys.map(() => new Set<string>());
  const perWeekScore: number[] = weekKeys.map(() => 0);

  for (const a of inScope) {
    if (!a.completedAt) continue;
    const key = mondayOf(wibDay(a.completedAt));
    const idx = weekIndex.get(key);
    if (idx === undefined) continue;
    weekly[idx]!.attempts += 1;
    perWeekScore[idx]! += a.score ?? 0;
    perWeekStudents[idx]!.add(a.userId);
  }

  for (let i = 0; i < weekly.length; i++) {
    const point = weekly[i]!;
    point.avgScore = point.attempts
      ? Math.round(perWeekScore[i]! / point.attempts)
      : 0;
    point.participation = totalStudents
      ? Math.round((perWeekStudents[i]!.size / totalStudents) * 100)
      : 0;
  }

  /* ── Class comparison ───────────────────────────────────────────────── */
  // Any completed attempt per student (for participation).
  const activeStudents = new Set(inScope.map((a) => a.userId));

  const classesOut: ClassComparisonRow[] = classes.map((c) => {
    const members = membersByClass.get(c.id) ?? [];
    const students = new Set(members).size;
    const memberSet = new Set(members);

    // Attempts by this class's members on modules this class can see.
    const own = inScope.filter((a) => memberSet.has(a.userId) && visibleToClass(c, a.moduleId));
    const best = new Map<string, { moduleId: string; score: number }>();
    for (const a of own) {
      const key = `${a.userId}:${a.moduleId}`;
      best.set(key, { moduleId: a.moduleId, score: Math.max(best.get(key)?.score ?? 0, a.score ?? 0) });
    }
    const modulesDone = [...best.values()].filter((b) => isPassed(b.score, moduleMeta.get(b.moduleId)!.kkm)).length;
    const avgScore = own.length
      ? Math.round(own.reduce((s, a) => s + (a.score ?? 0), 0) / own.length)
      : 0;

    const participants = new Set(
      members.filter((id) => activeStudents.has(id)),
    ).size;
    const participation = students
      ? Math.round((participants / students) * 100)
      : 0;

    return {
      classId: c.id,
      name: c.name,
      gradeLevel: c.gradeLevel,
      students,
      modulesDone,
      avgScore,
      participation,
      status: statusFor(avgScore),
    };
  });

  /* ── Topic mastery ──────────────────────────────────────────────────── */
  const topicMap = new Map<
    string,
    {
      topic: string;
      subject: string;
      correctWords: number;
      totalWords: number;
      attempts: number;
      moduleCount: number;
    }
  >();

  for (const m of modules) {
    if (!topicMap.has(m.topic)) {
      topicMap.set(m.topic, {
        topic: m.topic,
        subject: m.subject,
        correctWords: 0,
        totalWords: 0,
        attempts: 0,
        moduleCount: 0,
      });
    }
    topicMap.get(m.topic)!.moduleCount += 1;
  }

  for (const a of inScope) {
    const meta = moduleMeta.get(a.moduleId);
    if (!meta) continue;
    const row = topicMap.get(meta.topic);
    if (!row) continue;
    row.correctWords += a.correctWords;
    row.totalWords += a.totalWords;
    row.attempts += 1;
  }

  const topics: TopicMasteryRow[] = [...topicMap.values()]
    .filter((r) => r.attempts > 0 && r.totalWords > 0)
    .map((r) => ({
      topic: r.topic,
      subject: r.subject,
      accuracy: Math.round((r.correctWords / r.totalWords) * 100),
      correctWords: r.correctWords,
      totalWords: r.totalWords,
      attempts: r.attempts,
      moduleCount: r.moduleCount,
    }))
    .sort((a, b) => b.accuracy - a.accuracy);

  const remedial = topics
    .filter((t) => t.accuracy < 75)
    .sort((a, b) => a.accuracy - b.accuracy);

  /* ── Totals ─────────────────────────────────────────────────────────── */
  const avgScore = inScope.length
    ? Math.round(inScope.reduce((s, a) => s + (a.score ?? 0), 0) / inScope.length)
    : 0;

  const participantsAll = new Set(inScope.map((a) => a.userId)).size;
  const participation = totalStudents
    ? Math.round((participantsAll / totalStudents) * 100)
    : 0;

  return {
    weekly,
    classes: classesOut,
    topics,
    remedial,
    totals: {
      attempts: inScope.length,
      avgScore,
      participation,
      totalStudents,
      modules: moduleIds.length,
      remedialCount: remedial.length,
    },
  };
}
