import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, authMock } = vi.hoisted(() => ({
  prismaMock: { class: { findUnique: vi.fn(), update: vi.fn() } },
  authMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/auth", () => ({ auth: authMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { regenerateJoinCode } from "./actions";

const asUser = (role: string, id = "t1") => authMock.mockResolvedValue({ user: { id, role } });
const p2002 = () => Object.assign(new Error("unique"), { code: "P2002" });
const NOT_FOUND = { ok: false, error: "Kelas tidak ditemukan." };

describe("regenerateJoinCode", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.class.findUnique.mockResolvedValue({ id: "c1", teacherId: "t1" });
    prismaMock.class.update.mockResolvedValue({});
  });

  it("lets the owning teacher replace the code", async () => {
    asUser("TEACHER");
    const res = await regenerateJoinCode("c1");
    expect(res).toMatchObject({ ok: true });
    const code = (res as { joinCode: string }).joinCode;
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
    expect(prismaMock.class.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { joinCode: code },
    });
  });

  it("rejects another teacher", async () => {
    asUser("TEACHER", "t2");
    expect(await regenerateJoinCode("c1")).toEqual(NOT_FOUND);
    expect(prismaMock.class.update).not.toHaveBeenCalled();
  });

  it("rejects a student", async () => {
    asUser("STUDENT", "t1");
    expect(await regenerateJoinCode("c1")).toMatchObject({ ok: false });
    expect(prismaMock.class.update).not.toHaveBeenCalled();
  });

  it("rejects a missing session", async () => {
    authMock.mockResolvedValue(null);
    expect(await regenerateJoinCode("c1")).toMatchObject({ ok: false });
    expect(prismaMock.class.update).not.toHaveBeenCalled();
  });

  it("rethrows a non-P2002 update error without retrying", async () => {
    asUser("TEACHER");
    prismaMock.class.update.mockRejectedValue(new Error("boom"));
    await expect(regenerateJoinCode("c1")).rejects.toThrow("boom");
    expect(prismaMock.class.update).toHaveBeenCalledTimes(1);
  });

  it("rejects a non-string or empty classId before any DB call", async () => {
    asUser("TEACHER");
    for (const bad of [undefined, 42, {}, "", "   "]) {
      expect(await regenerateJoinCode(bad as unknown as string)).toEqual(NOT_FOUND);
    }
    expect(prismaMock.class.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.class.update).not.toHaveBeenCalled();
  });

  it("reports a class deleted before the update (P2025)", async () => {
    asUser("TEACHER");
    prismaMock.class.update.mockRejectedValue(
      Object.assign(new Error("gone"), { code: "P2025" }),
    );
    expect(await regenerateJoinCode("c1")).toEqual(NOT_FOUND);
  });

  it("lets an admin rotate any class", async () => {
    asUser("ADMIN", "a1");
    expect(await regenerateJoinCode("c1")).toMatchObject({ ok: true });
  });

  it("retries on a unique collision", async () => {
    asUser("TEACHER");
    prismaMock.class.update.mockRejectedValueOnce(p2002()).mockResolvedValueOnce({});
    expect(await regenerateJoinCode("c1")).toMatchObject({ ok: true });
    expect(prismaMock.class.update).toHaveBeenCalledTimes(2);
  });

  it("gives up after 5 collisions", async () => {
    asUser("TEACHER");
    prismaMock.class.update.mockRejectedValue(p2002());
    expect(await regenerateJoinCode("c1")).toEqual({
      ok: false,
      error: "Gagal membuat kode baru. Coba lagi.",
    });
    expect(prismaMock.class.update).toHaveBeenCalledTimes(5);
  });

  it("reports an unknown class", async () => {
    asUser("TEACHER");
    prismaMock.class.findUnique.mockResolvedValue(null);
    expect(await regenerateJoinCode("nope")).toEqual({
      ok: false,
      error: "Kelas tidak ditemukan.",
    });
  });
});
