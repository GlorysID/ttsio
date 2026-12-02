import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: { module: { findMany: vi.fn() }, attempt: { groupBy: vi.fn() }, classMember: { findMany: vi.fn() } },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { listTeacherModules } from "./queries";

const row = (role: string, classes: string[]) => ({
  id: "m1",
  kkm: 70,
  createdBy: { role, classesTaught: classes.map((name) => ({ name })) },
  _count: { words: 0, attempts: 0 },
});

describe("listTeacherModules", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.classMember.findMany.mockResolvedValue([]);
    prismaMock.attempt.groupBy.mockResolvedValue([]);
  });

  it("filters by author for a teacher and not for an admin", async () => {
    prismaMock.module.findMany.mockResolvedValue([]);
    await listTeacherModules("t1", false);
    expect(prismaMock.module.findMany.mock.calls[0]![0].where).toEqual({ createdById: "t1" });
    await listTeacherModules("a1", true);
    expect(prismaMock.module.findMany.mock.calls[1]![0].where).toEqual({});
  });

  it("counts studentsDone across all students for admin, only own classes for teacher", async () => {
    const g = (userId: string, score: number) => ({
      moduleId: "m1",
      userId,
      _count: { _all: 1 },
      _max: { score },
      _sum: { accuracy: score },
    });
    prismaMock.attempt.groupBy.mockResolvedValue([g("s1", 80), g("s2", 90), g("s3", 50)]); // s3 below KKM
    prismaMock.module.findMany.mockResolvedValue([{ ...row("TEACHER", []), _count: { words: 0, attempts: 4 } }]);
    prismaMock.classMember.findMany.mockResolvedValue([{ userId: "s1" }, { userId: "s3" }]);
    expect((await listTeacherModules("t1", false))[0]!.studentsDone).toBe(1);
    const all = (await listTeacherModules("a1", true))[0]!;
    expect(all.studentsDone).toBe(2);
    expect(all.completionRate).toBe(75);
    expect(all.avgAccuracy).toBe(73);
  });

  it("computes visibleTo for admin author, teacher with classes, teacher without", async () => {
    prismaMock.module.findMany.mockResolvedValue([row("ADMIN", []), row("TEACHER", ["VII-A", "VIII-B"]), row("TEACHER", [])]);
    const out = await listTeacherModules("a1", true);
    expect(out.map((m) => m.visibleTo)).toEqual(["Semua kelas", "VII-A, VIII-B", "Belum ada kelas"]);
  });
});
