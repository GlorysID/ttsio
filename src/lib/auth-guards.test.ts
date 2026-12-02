import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, authMock } = vi.hoisted(() => ({
  prismaMock: { user: { count: vi.fn() } },
  authMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/auth", () => ({ auth: authMock }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

import { assertRole, requireRole } from "./auth-guards";

describe("assertRole", () => {
  beforeEach(() => vi.resetAllMocks());

  it("rejects a demoted admin whose token still says ADMIN", async () => {
    authMock.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    prismaMock.user.count.mockResolvedValue(0);
    await expect(assertRole("ADMIN")).rejects.toThrow("FORBIDDEN");
    expect(prismaMock.user.count).toHaveBeenCalledWith({ where: { id: "a1", role: { in: ["ADMIN"] } } });
  });

  it("accepts a user whose DB role still matches", async () => {
    authMock.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    prismaMock.user.count.mockResolvedValue(1);
    await expect(assertRole("ADMIN")).resolves.toBeTruthy();
  });

  it("skips the DB re-check for teacher/student callers", async () => {
    authMock.mockResolvedValue({ user: { id: "t1", role: "TEACHER" } });
    await expect(assertRole("TEACHER", "ADMIN")).resolves.toBeTruthy();
    expect(prismaMock.user.count).not.toHaveBeenCalled();
  });

  it("rejects without querying when the token role is already wrong", async () => {
    authMock.mockResolvedValue({ user: { id: "t1", role: "TEACHER" } });
    await expect(assertRole("ADMIN")).rejects.toThrow("FORBIDDEN");
    expect(prismaMock.user.count).not.toHaveBeenCalled();
  });

  it("rejects anonymous callers", async () => {
    authMock.mockResolvedValue(null);
    await expect(assertRole("ADMIN")).rejects.toThrow("UNAUTHENTICATED");
  });
});

describe("requireRole", () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([
    ["TEACHER", "/portal"],
    ["ADMIN", "/portal"],
    ["STUDENT", "/beranda"],
  ])("sends a wrong-role %s to %s", async (role, dest) => {
    authMock.mockResolvedValue({ user: { id: "u", role } });
    await expect(requireRole("NOBODY" as never)).rejects.toThrow(`REDIRECT:${dest}`);
  });

  it("sends anonymous users to login", async () => {
    authMock.mockResolvedValue(null);
    await expect(requireRole("ADMIN")).rejects.toThrow("REDIRECT:/masuk");
  });
});
