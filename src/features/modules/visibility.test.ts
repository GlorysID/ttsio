import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    module: { count: vi.fn() },
    classMember: { findMany: vi.fn() },
    dailyChallenge: { findFirst: vi.fn() },
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/dates", () => ({ todayWIB: () => "2026-12-02" }));

import { canStudentPlay, classModuleWhere, studentModuleWhere } from "./visibility";

describe("visibility where-builders", () => {
  it("studentModuleWhere: published modules of the teachers of the student's classes, or admin's", () => {
    expect(studentModuleWhere("u1")).toEqual({
      status: "PUBLISHED",
      OR: [
        { createdBy: { classesTaught: { some: { members: { some: { userId: "u1" } } } } } },
        { createdBy: { role: "ADMIN" } },
      ],
    });
  });

  it("classModuleWhere: published modules of the class's teacher, or admin's", () => {
    expect(classModuleWhere("c1")).toEqual({
      status: "PUBLISHED",
      OR: [{ createdBy: { classesTaught: { some: { id: "c1" } } } }, { createdBy: { role: "ADMIN" } }],
    });
  });
});

describe("canStudentPlay", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.classMember.findMany.mockResolvedValue([{ classId: "c1" }]);
  });

  it("true for a module visible through the student's class teacher", async () => {
    prismaMock.module.count.mockResolvedValue(1);
    expect(await canStudentPlay("u1", "m1")).toBe(true);
    expect(prismaMock.module.count).toHaveBeenCalledWith({
      where: { id: "m1", ...studentModuleWhere("u1") },
    });
  });

  it("true for the module of an active global challenge", async () => {
    prismaMock.module.count.mockResolvedValue(0);
    prismaMock.dailyChallenge.findFirst.mockResolvedValue({ classId: null });
    expect(await canStudentPlay("u1", "m1")).toBe(true);
    expect(prismaMock.dailyChallenge.findFirst.mock.calls[0]![0].where).toMatchObject({
      moduleId: "m1",
      isActive: true,
      date: "2026-12-02", // only today's challenge, not past ones
      module: { status: "PUBLISHED" },
    });
  });

  it("true for a challenge scoped to the student's class", async () => {
    prismaMock.module.count.mockResolvedValue(0);
    prismaMock.dailyChallenge.findFirst.mockResolvedValue({ classId: "c1" });
    expect(await canStudentPlay("u1", "m1")).toBe(true);
  });

  it("false for a challenge scoped to another class", async () => {
    prismaMock.module.count.mockResolvedValue(0);
    prismaMock.dailyChallenge.findFirst.mockResolvedValue({ classId: "other" });
    expect(await canStudentPlay("u1", "m1")).toBe(false);
  });

  it("false when neither visible nor challenged", async () => {
    prismaMock.module.count.mockResolvedValue(0);
    prismaMock.dailyChallenge.findFirst.mockResolvedValue(null);
    expect(await canStudentPlay("u1", "m1")).toBe(false);
  });
});
