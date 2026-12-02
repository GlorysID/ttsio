import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    class: { findMany: vi.fn() },
    classMember: { findMany: vi.fn() },
    module: { findMany: vi.fn() },
    attempt: { findMany: vi.fn() },
    userStats: { findMany: vi.fn() },
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { getStudentsPageData, pageStudents } from "./queries";
import type { StudentRow } from "./types";

const user = (id: string) => ({ id, name: id, email: `${id}@x`, nisn: null, gradeLevel: null, avatarColor: null });
const done = (userId: string, moduleId: string, score: number) => ({
  userId,
  moduleId,
  classId: null,
  status: "COMPLETED",
  score,
  correctWords: 1,
  totalWords: 2,
  startedAt: new Date(),
  completedAt: new Date(),
});

describe("getStudentsPageData derived completion", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.class.findMany.mockResolvedValue([
      { id: "c1", name: "A", gradeLevel: "7", joinCode: "AAA", _count: { members: 2 } },
    ]);
    prismaMock.classMember.findMany.mockResolvedValue([
      { classId: "c1", userId: "u1", user: user("u1") },
      { classId: "c1", userId: "u2", user: user("u2") },
    ]);
    // c1 sees m1 and m2 only; m9 is invisible to the class.
    prismaMock.module.findMany.mockImplementation(async (args: { where?: object; select: object }) =>
      args.where
        ? [{ id: "m1" }, { id: "m2" }]
        : [
            { id: "m1", title: "M1", topic: "t", kkm: 70 },
            { id: "m2", title: "M2", topic: "t", kkm: 70 },
            { id: "m9", title: "M9", topic: "t", kkm: 70 },
          ],
    );
    prismaMock.attempt.findMany.mockResolvedValue([
      done("u1", "m1", 90), // passes
      done("u1", "m2", 50), // below KKM
      done("u1", "m9", 100), // invisible module
      done("u2", "m1", 40), // below KKM
    ]);
    // Stale counters must not be displayed.
    prismaMock.userStats.findMany.mockResolvedValue([
      { userId: "u1", xp: 0, currentStreak: 0, modulesCompleted: 13 },
      { userId: "u2", xp: 0, currentStreak: 0, modulesCompleted: 5 },
    ]);
  });

  it("modulesCompleted is the visible best>=KKM count, not UserStats.modulesCompleted", async () => {
    const r = await getStudentsPageData("t1", false);
    const byId = Object.fromEntries(r.students.map((s) => [s.id, s]));
    expect(byId.u1!.modulesCompleted).toBe(1);
    expect(byId.u1!.modulesCompleted).toBe(byId.u1!.perClass.c1!.completed);
    expect(byId.u2!.modulesCompleted).toBe(0);
  });

  it("an unknown classId is treated as all classes", async () => {
    const r = await getStudentsPageData("t1", false, { classId: "ALL" });
    expect(r.total).toBe(2);
  });

  it("avgCompletion uses best >= KKM, not any completed attempt", async () => {
    const r = await getStudentsPageData("t1", false);
    // 1 pass out of 2 modules x 2 students = 25% (any-completed would give 75%)
    expect(r.stats.avgCompletion).toBe(25);
  });
});

describe("pageStudents", () => {
  const rows = Array.from({ length: 60 }, (_, i) => ({
    ...(user(`u${i}`) as object),
    name: i === 7 ? "Budi Santoso" : `Siswa ${String(i).padStart(2, "0")}`,
    nisn: i === 7 ? "00123" : `99${i}`,
    classIds: i < 30 ? ["a"] : ["b"],
  })) as unknown as StudentRow[];

  it("slices 25 per page and clamps the page", () => {
    expect(pageStudents(rows, {}).rows).toHaveLength(25);
    expect(pageStudents(rows, { page: 3 }).rows).toHaveLength(10);
    expect(pageStudents(rows, { page: 3 }).pageCount).toBe(3);
    expect(pageStudents(rows, { page: 99 }).page).toBe(3);
    expect(pageStudents(rows, { page: -4 }).page).toBe(1);
  });

  it("searches name and NISN case-insensitively", () => {
    expect(pageStudents(rows, { q: "budi" }).rows.map((r) => r.id)).toEqual(["u7"]);
    expect(pageStudents(rows, { q: "00123" }).total).toBe(1);
  });

  it("filters by class and returns an empty page for no match", () => {
    expect(pageStudents(rows, { classId: "b" }).total).toBe(30);
    const none = pageStudents(rows, { q: "zzz" });
    expect(none).toMatchObject({ rows: [], total: 0, page: 1, pageCount: 1 });
  });
});
