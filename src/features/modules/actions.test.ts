import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, authMock } = vi.hoisted(() => ({
  prismaMock: {
    module: { findUnique: vi.fn(), update: vi.fn() },
    user: { count: vi.fn() },
  },
  authMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/auth", () => ({ auth: authMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { generateLayout } from "@/lib/crossword";
import { publishModule, regenerateGrid, unpublishModule, updateModule } from "./actions";

const LOCKED_MSG = "Kembalikan modul ke draf dulu untuk mengubah grid atau kata.";

const WORDS = ["KUCING", "ANJING", "BURUNG"];
const layout = generateLayout(WORDS.map((answer) => ({ answer, clue: "c" })), { seed: 1, maxRetries: 60 });

function mod(gradeLevel: string) {
  return {
    id: "m1",
    createdById: "t1",
    gradeLevel,
    layoutJson: JSON.stringify(layout),
    words: layout.words.map((w, i) => ({ id: `w${i}`, answer: w.answer })),
  };
}

describe("publishModule", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.user.count.mockResolvedValue(1); // assertRole DB re-check
    authMock.mockResolvedValue({ user: { id: "t1", role: "TEACHER" } });
  });

  it("flips the module to PUBLISHED", async () => {
    prismaMock.module.findUnique.mockResolvedValue(mod("Kelas IX"));
    expect(await publishModule("m1")).toEqual({ ok: true });
    expect(prismaMock.module.update.mock.calls[0][0].data).toMatchObject({ status: "PUBLISHED" });
  });
});

describe("updateModule", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.user.count.mockResolvedValue(1); // assertRole DB re-check
    authMock.mockResolvedValue({ user: { id: "t1", role: "TEACHER" } });
    prismaMock.module.findUnique.mockResolvedValue({ createdById: "t1", gradeLevel: "Kelas X", status: "PUBLISHED" });
  });

  it("saves field changes on a PUBLISHED module", async () => {
    expect(await updateModule("m1", { gradeLevel: "Kelas X" })).toEqual({ ok: true });
    expect(prismaMock.module.update).toHaveBeenCalledTimes(1);
  });
});

describe("published grid lock and unpublish", () => {
  const placed = layout.words.map((w) => ({ ...w, clue: w.clue ?? "c", source: "MANUAL" as const }));
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.user.count.mockResolvedValue(1);
    authMock.mockResolvedValue({ user: { id: "t1", role: "TEACHER" } });
    prismaMock.module.findUnique.mockResolvedValue({ id: "m1", createdById: "t1", gradeLevel: "Kelas X", status: "PUBLISHED", words: [] });
  });

  it("unpublishModule sets DRAFT for the owner", async () => {
    expect(await unpublishModule("m1")).toEqual({ ok: true });
    expect(prismaMock.module.update.mock.calls[0][0].data).toMatchObject({ status: "DRAFT" });
  });

  it("unpublishModule rejects a non-owner", async () => {
    authMock.mockResolvedValue({ user: { id: "t2", role: "TEACHER" } });
    expect(await unpublishModule("m1")).toMatchObject({ ok: false });
    expect(prismaMock.module.update).not.toHaveBeenCalled();
  });

  it("regenerateGrid is rejected while PUBLISHED", async () => {
    expect(await regenerateGrid("m1")).toEqual({ ok: false, error: LOCKED_MSG });
  });

  it("a word-changing updateModule is rejected while PUBLISHED", async () => {
    const r = await updateModule("m1", { layout: { width: layout.width, height: layout.height, cells: layout.cells, words: placed }, words: placed });
    expect(r).toEqual({ ok: false, error: LOCKED_MSG });
    expect(prismaMock.module.update).not.toHaveBeenCalled();
  });
});
