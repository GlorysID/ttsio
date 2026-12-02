import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, signInMock, rateLimitMock } = vi.hoisted(() => ({
  prismaMock: {
    user: { findUnique: vi.fn(), create: vi.fn() },
    class: { findUnique: vi.fn() },
  },
  signInMock: vi.fn(),
  rateLimitMock: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: rateLimitMock }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }) }));
vi.mock("@/auth", () => ({ signIn: signInMock, signOut: vi.fn() }));
vi.mock("@/auth.config", () => ({ getUserRoleRedirect: () => "/beranda" }));
vi.mock("next-auth", () => ({ AuthError: class extends Error {} }));
vi.mock("bcryptjs", () => ({ default: { hash: vi.fn().mockResolvedValue("hashed") } }));

import { loginAction, registerUser } from "./actions";

function form(overrides: Record<string, string> = {}) {
  const fd = new FormData();
  const base = {
    name: "Budi Santoso",
    email: "Budi@Sekolah.id",
    password: "rahasia123",
    role: "STUDENT",
    joinCode: " viia-2026 ",
    ...overrides,
  };
  for (const [k, v] of Object.entries(base)) fd.set(k, v);
  return fd;
}

describe("registerUser join code", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rateLimitMock.mockReturnValue(true);
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.class.findUnique.mockResolvedValue({ id: "class-1" });
    prismaMock.user.create.mockResolvedValue({ id: "u1" });
    signInMock.mockResolvedValue(undefined);
  });

  it("normalizes the code and enrolls the student in that class", async () => {
    await registerUser({}, form());
    expect(prismaMock.class.findUnique).toHaveBeenCalledWith({
      where: { joinCode: "VIIA-2026" },
      select: { id: true },
    });
    const { data } = prismaMock.user.create.mock.calls[0][0];
    expect(data.role).toBe("STUDENT");
    expect(data.memberships).toEqual({ create: { classId: "class-1" } });
    expect(data.stats).toEqual({ create: {} });
  });

  it("rejects an unknown code without creating a user", async () => {
    prismaMock.class.findUnique.mockResolvedValue(null);
    const res = await registerUser({}, form());
    expect(res.fieldErrors?.joinCode).toBe(
      "Kode kelas tidak ditemukan. Minta kode ke guru kamu.",
    );
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("rejects a missing code without creating a user", async () => {
    const res = await registerUser({}, form({ joinCode: "   " }));
    expect(res.fieldErrors?.joinCode).toBe("Kode kelas wajib diisi");
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("rejects a duplicate email without creating a user", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "existing" });
    const res = await registerUser({}, form());
    expect(res.fieldErrors?.email).toBe("Email sudah terdaftar");
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it("checks the join code before the email so emails cannot be probed", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "existing" });
    prismaMock.class.findUnique.mockResolvedValue(null);
    const res = await registerUser({}, form());
    expect(res.fieldErrors?.joinCode).toBeDefined();
    expect(res.fieldErrors?.email).toBeUndefined();
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });
});


describe("auth rate limits", () => {
  const loginForm = () => {
    const fd = new FormData();
    fd.set("email", " A@B.id ");
    fd.set("password", "x");
    return fd;
  };
  const TOO_MANY = "Terlalu banyak percobaan. Coba lagi sebentar lagi.";

  beforeEach(() => {
    vi.clearAllMocks();
    rateLimitMock.mockReturnValue(true);
  });

  it("blocks login on the per-IP+email limit before touching the DB", async () => {
    rateLimitMock.mockImplementation((key: string) => !key.startsWith("login:"));
    const res = await loginAction({}, loginForm());
    expect(res).toEqual({ error: TOO_MANY, email: " A@B.id " });
    expect(rateLimitMock).toHaveBeenCalledWith("login:1.2.3.4:a@b.id", 10, 60_000);
    expect(signInMock).not.toHaveBeenCalled();
  });

  it("blocks login on the per-IP flood cap (100/min)", async () => {
    rateLimitMock.mockImplementation((key: string) => !key.startsWith("login-ip:"));
    const res = await loginAction({}, loginForm());
    expect(res.error).toBe(TOO_MANY);
    expect(rateLimitMock).toHaveBeenCalledWith("login-ip:1.2.3.4", 100, 60_000);
    expect(signInMock).not.toHaveBeenCalled();
  });

  it("blocks register per IP at 60/min and creates nothing", async () => {
    rateLimitMock.mockReturnValue(false);
    const res = await registerUser({}, form());
    expect(res.error).toBe(TOO_MANY);
    expect(rateLimitMock).toHaveBeenCalledWith("register:1.2.3.4", 60, 60_000);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });
});
