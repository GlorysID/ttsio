import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, lockedMock, validateMock, playMock } = vi.hoisted(() => ({
  prismaMock: {
    module: { findUnique: vi.fn() },
    attemptAnswer: { findMany: vi.fn() },
    dailyChallenge: { findFirst: vi.fn() },
    $transaction: vi.fn(),
  },
  lockedMock: vi.fn(),
  validateMock: vi.fn(),
  playMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/auth-guards", () => ({
  assertRole: async () => ({ user: { id: "u1", role: "STUDENT" } }),
}));
vi.mock("@/lib/server-validate", () => ({ validateAttemptOwner: validateMock }));
vi.mock("@/features/modules/visibility", () => ({ canStudentPlay: playMock }));
vi.mock("@/features/student/queries", () => ({ isModuleLockedFor: lockedMock }));

import { startAttempt, submitAttempt, useHint } from "./actions";

const published = (kkm = 70) => ({
  id: "m1",
  status: "PUBLISHED",
  kkm,
  words: [{ id: "w1", answer: "KUALA" }],
  layoutJson: "{}",
});

describe("lock gate in play actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.module.findUnique.mockResolvedValue(published());
    playMock.mockResolvedValue(true);
    validateMock.mockResolvedValue({ id: "a1", moduleId: "m1", startedAt: new Date() });
  });

  it("startAttempt rejects a locked module", async () => {
    lockedMock.mockResolvedValue(true);
    await expect(startAttempt("m1")).rejects.toThrow("MODULE_LOCKED");
  });

  it("submitAttempt rejects a locked module and never claims the attempt", async () => {
    lockedMock.mockResolvedValue(true);
    const res = await submitAttempt("a1", { w1: "KUALA" });
    expect(res).toMatchObject({ ok: false });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });
});

describe("submit after the module returns to draft", () => {
  it("is rejected and never claims the attempt", async () => {
    vi.resetAllMocks();
    validateMock.mockResolvedValue({ id: "a1", moduleId: "m1", startedAt: new Date() });
    lockedMock.mockResolvedValue(false);
    prismaMock.module.findUnique.mockResolvedValue({ ...published(), status: "DRAFT" });
    expect(await submitAttempt("a1", { w1: "KUALA" })).toMatchObject({ ok: false });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });
});

describe("useHint after the module returns to draft", () => {
  it("is rejected", async () => {
    vi.resetAllMocks();
    validateMock.mockResolvedValue({ id: "a1", moduleId: "m1", hintsUsed: 0, startedAt: new Date() });
    lockedMock.mockResolvedValue(false);
    prismaMock.module.findUnique.mockResolvedValue({ status: "DRAFT" });
    expect(await useHint("a1", "w1", [])).toEqual({ ok: false, error: "Modul ini sudah tidak tersedia." });
  });

  it("returns a failure (not a throw) when the module is locked", async () => {
    vi.resetAllMocks();
    validateMock.mockResolvedValue({ id: "a1", moduleId: "m1", hintsUsed: 0, startedAt: new Date() });
    lockedMock.mockResolvedValue(true);
    expect(await useHint("a1", "w1", [])).toMatchObject({ ok: false, error: expect.stringContaining("terkunci") });
  });
});

describe("submitAttempt result pin", () => {
  it("scores per word and keeps usedHint from earlier hint rows", async () => {
    lockedMock.mockResolvedValue(false);
    prismaMock.module.findUnique.mockResolvedValue({
      ...published(),
      words: [
        { id: "w1", answer: "KUALA" },
        { id: "w2", answer: "ROMA" },
        { id: "w3", answer: "PARIS" },
      ],
    });
    prismaMock.attemptAnswer.findMany.mockResolvedValue([{ id: "a1_w2", usedHint: true }]);
    prismaMock.dailyChallenge.findFirst.mockResolvedValue(null);
    const upsert = vi.fn();
    const tx = {
      attempt: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({ hintsUsed: 1 }),
        update: vi.fn(),
        count: vi.fn().mockResolvedValue(0),
      },
      userStats: {
        findUnique: vi.fn().mockResolvedValue(null),
        upsert: vi.fn().mockResolvedValue({ xp: 10, level: 1 }),
        update: vi.fn(),
      },
      challengeCompletion: { findUnique: vi.fn() },
      attemptAnswer: { upsert },
    };
    prismaMock.$transaction.mockImplementation((fn: (t: typeof tx) => unknown) => fn(tx));
    const res = await submitAttempt("a1", { w1: "kuala", w2: "salah" });
    expect(res).toMatchObject({ scorePercent: 33, correctWords: 1, totalWords: 3, passed: false });
    const rows = upsert.mock.calls.map((c) => c[0].create);
    expect(rows.map((r) => [r.wordId, r.isCorrect, r.usedHint])).toEqual([
      ["w1", true, false],
      ["w2", false, true],
      ["w3", false, false],
    ]);
  });
});

describe("submitAttempt rewards", () => {
  /** Runs submitAttempt with the transaction mocked; `earlierPasses` = earlier passing attempts. */
  async function submit(typed: string, kkm: number, earlierPasses: number) {
    lockedMock.mockResolvedValue(false);
    prismaMock.module.findUnique.mockResolvedValue(published(kkm));
    prismaMock.attemptAnswer.findMany.mockResolvedValue([]);
    prismaMock.dailyChallenge.findFirst.mockResolvedValue(null);
    const tx = {
      attempt: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({ hintsUsed: 0 }),
        update: vi.fn(),
        count: vi.fn().mockResolvedValue(earlierPasses),
      },
      userStats: {
        findUnique: vi.fn().mockResolvedValue({ currentStreak: 4, bestStreak: 6, lastPlayedDate: "2020-01-01" }),
        upsert: vi.fn().mockResolvedValue({ xp: 100, level: 2 }),
        update: vi.fn(),
      },
      challengeCompletion: { findUnique: vi.fn() },
      attemptAnswer: { upsert: vi.fn() },
    };
    prismaMock.$transaction.mockImplementation((fn: (t: typeof tx) => unknown) => fn(tx));
    const res = await submitAttempt("a1", { w1: typed });
    return { res: res as Exclude<typeof res, { ok: false }>, tx };
  }

  it("replay pass: firstPass=false, 0 XP, streak untouched", async () => {
    const { res, tx } = await submit("KUALA", 70, 1);
    expect(res).toMatchObject({ passed: true, firstPass: false, xpEarned: 0, streak: 4 });
    expect(tx.userStats.upsert.mock.calls[0]![0].update).toMatchObject({
      currentStreak: 4,
      lastPlayedDate: "2020-01-01",
    });
  });

  it("first pass earns XP and moves the streak", async () => {
    const { res } = await submit("KUALA", 70, 0);
    expect(res).toMatchObject({ passed: true, firstPass: true, streak: 1 });
    expect(res.xpEarned).toBeGreaterThan(0);
  });

  it("failing earns nothing and is not passed", async () => {
    const { res } = await submit("SALAH", 70, 0);
    expect(res).toMatchObject({ passed: false, firstPass: false, xpEarned: 0, streak: 4 });
  });

  it("`passed` follows isPassed, not the challenge rule (kkm 0, empty answer)", async () => {
    const { res } = await submit("", 0, 1);
    expect(res.passed).toBe(true);
  });
});
