import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, roleMock } = vi.hoisted(() => {
  const dailyChallenge = { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() };
  return {
    prismaMock: {
      module: { findUnique: vi.fn() },
      dailyChallenge,
      $transaction: vi.fn((fn: (tx: unknown) => unknown) => fn({ dailyChallenge })),
    },
    roleMock: vi.fn(),
  };
});

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/auth-guards", () => ({ assertRole: roleMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { scheduleDailyChallenge } from "./actions";

const input = { date: "2026-12-05", moduleId: "m1", rewardXp: 150 };

describe("scheduleDailyChallenge date clash", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.$transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
      fn({ dailyChallenge: prismaMock.dailyChallenge }),
    );
    roleMock.mockResolvedValue({ user: { id: "t2", role: "TEACHER" } });
    prismaMock.module.findUnique.mockResolvedValue({ id: "m1", title: "M", status: "PUBLISHED", createdById: "t2" });
  });

  it("tells a second teacher the date is taken", async () => {
    prismaMock.dailyChallenge.findFirst.mockResolvedValueOnce({ id: "c1", module: { createdById: "t1" } });
    expect(await scheduleDailyChallenge(input)).toMatchObject({
      ok: false,
      error: "Tanggal ini sudah dipakai tantangan lain.",
    });
  });

  it("runs the check and the write in one transaction", async () => {
    prismaMock.dailyChallenge.findFirst.mockResolvedValue(null);
    prismaMock.dailyChallenge.create.mockResolvedValue({ id: "c9" });
    expect(await scheduleDailyChallenge(input)).toEqual({ ok: true, challengeId: "c9" });
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
  });

  it("maps a moduleId unique race to the module-scheduled message", async () => {
    prismaMock.dailyChallenge.findFirst.mockResolvedValue(null);
    prismaMock.dailyChallenge.create.mockRejectedValue({ code: "P2002", meta: { target: ["moduleId"] } });
    expect(await scheduleDailyChallenge(input)).toMatchObject({
      ok: false,
      error: "Modul ini sudah dijadwalkan sebagai tantangan.",
    });
  });
});
