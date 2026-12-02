import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: { user: { findUnique: vi.fn() } },
}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { clearRefreshCache, JWT_RECHECK_MS, refreshJwt } from "./auth-refresh";

const T0 = 1_000_000;
const token = (checkedAt?: number) => ({
  id: "u1",
  role: "TEACHER" as const,
  name: "Lama",
  avatarColor: "#fff",
  checkedAt,
});

describe("refreshJwt", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    clearRefreshCache();
  });

  it("leaves the token unchanged within 5 minutes without touching the DB", async () => {
    const t = token(T0);
    expect(await refreshJwt(t, T0 + JWT_RECHECK_MS - 1)).toBe(t);
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it("refreshes role, name and avatar after 5 minutes", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "STUDENT", name: "Baru", avatarColor: "#000" });
    const t = await refreshJwt(token(T0), T0 + JWT_RECHECK_MS);
    expect(t).toMatchObject({ id: "u1", role: "STUDENT", name: "Baru", avatarColor: "#000", checkedAt: T0 + JWT_RECHECK_MS });
  });

  it("refreshes a legacy token that has no checkedAt", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "TEACHER", name: "Lama", avatarColor: null });
    const t = await refreshJwt(token(undefined), T0);
    expect(t?.checkedAt).toBe(T0);
  });

  it("returns null when the user was deleted", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    expect(await refreshJwt(token(T0), T0 + JWT_RECHECK_MS)).toBeNull();
  });

  it("keeps the session when the DB check itself fails", async () => {
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const t = token(T0);
    expect(await refreshJwt(t, T0 + JWT_RECHECK_MS)).toBe(t);
  });

  it("hits the DB once per 5 minutes even when the cookie is never updated", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "STUDENT", name: "Baru", avatarColor: null });
    const stale = token(T0); // the same stale cookie token on every call
    const first = await refreshJwt(stale, T0 + JWT_RECHECK_MS + 1);
    const second = await refreshJwt(stale, T0 + JWT_RECHECK_MS + 60_000);
    expect(prismaMock.user.findUnique).toHaveBeenCalledTimes(1);
    expect(second).toMatchObject({ role: "STUDENT", name: "Baru" });
    expect(first?.role).toBe("STUDENT");
  });

  it("keeps returning null for a deleted user within the window", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    expect(await refreshJwt(token(T0), T0 + JWT_RECHECK_MS)).toBeNull();
    expect(await refreshJwt(token(T0), T0 + JWT_RECHECK_MS + 1000)).toBeNull();
    expect(prismaMock.user.findUnique).toHaveBeenCalledTimes(1);
  });
});
