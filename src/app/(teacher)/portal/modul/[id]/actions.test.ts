import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: { module: { findUnique: vi.fn(), update: vi.fn() } },
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/auth-guards", () => ({
  assertRole: async () => ({ user: { id: "t1", role: "TEACHER" } }),
}));

import { updateModuleSettings } from "./actions";

const mod = (status: string) => ({ id: "m1", createdById: "t1", status, kkm: 70 });

describe("updateModuleSettings KKM lock", () => {
  beforeEach(() => vi.resetAllMocks());

  it("rejects a KKM change while PUBLISHED", async () => {
    prismaMock.module.findUnique.mockResolvedValue(mod("PUBLISHED"));
    const r = await updateModuleSettings("m1", { kkm: 80 });
    expect(r).toEqual({ ok: false, error: "Kembalikan modul ke draf dulu untuk mengubah KKM." });
    expect(prismaMock.module.update).not.toHaveBeenCalled();
  });

  it("accepts an unchanged KKM while PUBLISHED", async () => {
    prismaMock.module.findUnique.mockResolvedValue(mod("PUBLISHED"));
    expect(await updateModuleSettings("m1", { kkm: 70 })).toEqual({ ok: true });
  });

  it("changes KKM on a DRAFT", async () => {
    prismaMock.module.findUnique.mockResolvedValue(mod("DRAFT"));
    expect(await updateModuleSettings("m1", { kkm: 80 })).toEqual({ ok: true });
    expect(prismaMock.module.update).toHaveBeenCalled();
  });
});
