import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    class: { findMany: vi.fn() },
    module: { findMany: vi.fn() },
    classMember: { findMany: vi.fn() },
    attempt: { findMany: vi.fn() },
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { getReportData } from "./queries";

const mod = (id: string, over: object = {}) => ({
  id,
  topic: "T",
  subject: "S",
  kkm: 70,
  status: "PUBLISHED",
  createdById: "t1",
  createdBy: { role: "TEACHER" },
  ...over,
});
const att = (userId: string, moduleId: string, score: number) => ({
  userId,
  classId: null,
  moduleId,
  score,
  correctWords: 1,
  totalWords: 2,
  completedAt: new Date(),
});

describe("getReportData scope", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.class.findMany.mockResolvedValue([{ id: "c1", name: "A", gradeLevel: "7", teacherId: "t1" }]);
    prismaMock.classMember.findMany.mockResolvedValue([
      { classId: "c1", userId: "u1" },
      { classId: "c1", userId: "u2" },
    ]);
  });

  it("scopes attempts by the teacher's modules only, never by attempt.classId", async () => {
    prismaMock.module.findMany.mockResolvedValue([mod("m1")]);
    prismaMock.attempt.findMany.mockResolvedValue([]);
    await getReportData("t1", false);
    expect(prismaMock.attempt.findMany.mock.calls[0]![0].where).toEqual({
      status: "COMPLETED",
      moduleId: { in: ["m1"] },
    });
  });

  it("ignores attempts on modules the class cannot see (drafts) and non-members", async () => {
    prismaMock.module.findMany.mockResolvedValue([mod("m1"), mod("mDraft", { status: "DRAFT" })]);
    prismaMock.attempt.findMany.mockResolvedValue([
      att("u1", "m1", 80),
      att("u1", "mDraft", 100),
      att("stranger", "m1", 100),
    ]);
    const r = await getReportData("t1", false);
    expect(r.totals.attempts).toBe(1);
    expect(r.classes[0]!.avgScore).toBe(80);
  });

  it("class modulesDone counts distinct (student, module) with best >= KKM, not stored counters", async () => {
    prismaMock.module.findMany.mockResolvedValue([mod("m1"), mod("m2", { kkm: 90 })]);
    prismaMock.attempt.findMany.mockResolvedValue([
      att("u1", "m1", 50),
      att("u1", "m1", 80), // u1 passes m1 once (two attempts)
      att("u2", "m1", 60), // below KKM
      att("u2", "m2", 85), // below its KKM 90
    ]);
    const r = await getReportData("t1", false);
    expect(r.classes[0]!.modulesDone).toBe(1);
  });
});
