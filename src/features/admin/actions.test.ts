import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, authMock } = vi.hoisted(() => ({
  prismaMock: {
    user: { findUnique: vi.fn(), create: vi.fn(), count: vi.fn() },
    class: { create: vi.fn() },
  },
  authMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/auth", () => ({ auth: authMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createClass, createTeacher } from "./actions";

const asUser = (role: string) => authMock.mockResolvedValue({ user: { id: "a1", role } });
const p2002 = () => Object.assign(new Error("unique"), { code: "P2002" });
const NO_ACCESS = { ok: false, error: "Kamu tidak punya akses." };

describe("createTeacher", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.user.count.mockResolvedValue(1); // assertRole DB re-check
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({ id: "t9" });
  });

  it("creates a TEACHER with a hashed temp password", async () => {
    asUser("ADMIN");
    const res = await createTeacher({ name: "  Bu Sari ", email: "Sari@Sekolah.ID" });
    expect(res).toMatchObject({ ok: true, teacherId: "t9" });
    const { tempPassword } = res as { tempPassword: string };
    const data = prismaMock.user.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ role: "TEACHER", email: "sari@sekolah.id", name: "Bu Sari" });
    expect(data.passwordHash).not.toBe(tempPassword);
    expect(bcrypt.compareSync(tempPassword, data.passwordHash)).toBe(true);
  });

  it("normalizes padded mixed-case email before validating", async () => {
    asUser("ADMIN");
    expect(await createTeacher({ name: "Guru Baru", email: "  Guru.Baru@TTSIO.id  " })).toMatchObject({ ok: true });
    expect(prismaMock.user.create.mock.calls[0][0].data.email).toBe("guru.baru@ttsio.id");
  });

  it("rejects a teacher caller", async () => {
    asUser("TEACHER");
    expect(await createTeacher({ name: "Bu Sari", email: "s@x.id" })).toEqual(NO_ACCESS);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("rejects a missing session", async () => {
    authMock.mockResolvedValue(null);
    expect(await createTeacher({ name: "Bu Sari", email: "s@x.id" })).toEqual(NO_ACCESS);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("rejects an existing email", async () => {
    asUser("ADMIN");
    prismaMock.user.findUnique.mockResolvedValue({ id: "u1" });
    expect(await createTeacher({ name: "Bu Sari", email: "s@x.id" })).toEqual({
      ok: false,
      error: "Email sudah terdaftar.",
    });
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("rejects invalid input without touching the DB", async () => {
    asUser("ADMIN");
    expect(await createTeacher({ name: "Bu Sari", email: "bukan-email" })).toMatchObject({ ok: false });
    expect(await createTeacher({ name: "B", email: "s@x.id" })).toMatchObject({ ok: false });
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });
});

describe("createClass", () => {
  const input = { name: "Kelas VII-C", gradeLevel: "VII", teacherId: "t1" };
  beforeEach(() => {
    vi.resetAllMocks();
    prismaMock.user.count.mockResolvedValue(1); // assertRole DB re-check
    prismaMock.user.findUnique.mockResolvedValue({ id: "t1", role: "TEACHER" });
    prismaMock.class.create.mockResolvedValue({ id: "c9" });
  });

  it("creates a class with a join code", async () => {
    asUser("ADMIN");
    const res = await createClass(input);
    expect(res).toMatchObject({ ok: true, classId: "c9" });
    const { joinCode } = res as { joinCode: string };
    expect(joinCode).toMatch(/^[A-Z2-9]{6}$/);
    expect(prismaMock.class.create).toHaveBeenCalledWith({ data: { ...input, joinCode } });
  });

  it("rejects a non-teacher teacherId", async () => {
    asUser("ADMIN");
    prismaMock.user.findUnique.mockResolvedValue({ id: "t1", role: "STUDENT" });
    expect(await createClass(input)).toEqual({ ok: false, error: "Guru tidak ditemukan." });
    expect(prismaMock.class.create).not.toHaveBeenCalled();
  });

  it("rejects an unknown teacherId", async () => {
    asUser("ADMIN");
    prismaMock.user.findUnique.mockResolvedValue(null);
    expect(await createClass(input)).toEqual({ ok: false, error: "Guru tidak ditemukan." });
    expect(prismaMock.class.create).not.toHaveBeenCalled();
  });

  it("rejects a teacher caller", async () => {
    asUser("TEACHER");
    expect(await createClass(input)).toEqual(NO_ACCESS);
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.class.create).not.toHaveBeenCalled();
  });

  it("retries after a join code collision", async () => {
    asUser("ADMIN");
    prismaMock.class.create.mockRejectedValueOnce(p2002()).mockResolvedValueOnce({ id: "c9" });
    expect(await createClass(input)).toMatchObject({ ok: true, classId: "c9" });
    expect(prismaMock.class.create).toHaveBeenCalledTimes(2);
  });

  it("fails after 5 collisions", async () => {
    asUser("ADMIN");
    prismaMock.class.create.mockRejectedValue(p2002());
    expect(await createClass(input)).toEqual({
      ok: false,
      error: "Gagal membuat kode kelas. Coba lagi.",
    });
    expect(prismaMock.class.create).toHaveBeenCalledTimes(5);
  });

  it("rethrows a non-P2002 error without retrying", async () => {
    asUser("ADMIN");
    prismaMock.class.create.mockRejectedValue(new Error("boom"));
    await expect(createClass(input)).rejects.toThrow("boom");
    expect(prismaMock.class.create).toHaveBeenCalledTimes(1);
  });

  it("accepts grade IX", async () => {
    asUser("ADMIN");
    expect(await createClass({ ...input, gradeLevel: "IX" })).toMatchObject({ ok: true });
    expect(prismaMock.class.create.mock.calls[0][0].data.gradeLevel).toBe("IX");
  });

  it("rejects an invalid gradeLevel", async () => {
    asUser("ADMIN");
    expect(await createClass({ ...input, gradeLevel: "XIII" })).toMatchObject({ ok: false });
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.class.create).not.toHaveBeenCalled();
  });
});
