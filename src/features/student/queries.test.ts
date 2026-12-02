import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    module: { findMany: vi.fn() },
    attempt: { findMany: vi.fn() },
    classMember: { findMany: vi.fn() },
    dailyChallenge: { findMany: vi.fn() },
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { getTodayChallenge, getTodayChallengeModuleIds, isModuleLockedFor } from "./queries";

const mod = (id: string) => ({
  id, title: id, subject: "s", category: null, topic: "t", difficulty: "EASY", kkm: 70,
});

describe("daily-challenge unlocks", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.classMember.findMany.mockResolvedValue([{ classId: "c1" }]);
    prismaMock.module.findMany.mockResolvedValue(["m1", "m2", "m3", "m4"].map(mod));
    prismaMock.attempt.findMany.mockResolvedValue([]); // m1 current, m2..m4 locked
    prismaMock.dailyChallenge.findMany.mockResolvedValue([{ moduleId: "m3" }, { moduleId: "m4" }]);
  });

  it("asks for every active challenge today that is global or in the student's classes", async () => {
    expect(await getTodayChallengeModuleIds("u1")).toEqual(["m3", "m4"]);
    expect(prismaMock.dailyChallenge.findMany.mock.calls[0]![0].where).toMatchObject({
      isActive: true,
      date: expect.any(String),
      OR: [{ classId: null }, { classId: { in: ["c1"] } }],
    });
  });

  it("only counts challenges whose module is PUBLISHED (module returned to draft)", async () => {
    prismaMock.dailyChallenge.findMany.mockResolvedValue([]);
    await getTodayChallengeModuleIds("u1");
    await getTodayChallenge("u1");
    for (const call of prismaMock.dailyChallenge.findMany.mock.calls) {
      expect(call[0].where).toMatchObject({ module: { status: "PUBLISHED" } });
    }
    expect(prismaMock.dailyChallenge.findMany).toHaveBeenCalledTimes(2);
  });

  it("each applicable challenge module (global and class) is unlocked; others stay locked", async () => {
    expect(await isModuleLockedFor("u1", "STUDENT", "m2")).toBe(true);
    expect(await isModuleLockedFor("u1", "STUDENT", "m3")).toBe(false);
    expect(await isModuleLockedFor("u1", "STUDENT", "m4")).toBe(false);
  });

  it("staff are never locked", async () => {
    expect(await isModuleLockedFor("t1", "TEACHER", "m2")).toBe(false);
  });
});
