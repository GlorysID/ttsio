import { describe, expect, it } from "vitest";
import { canManageModule, diffWords, findUnplacedWords } from "./utils";
import type { LayoutData } from "./schema";

describe("canManageModule", () => {
  const mod = { createdById: "t1" };
  it("allows the owner", () => {
    expect(canManageModule({ id: "t1", role: "TEACHER" }, mod)).toBe(true);
  });
  it("blocks another teacher", () => {
    expect(canManageModule({ id: "t2", role: "TEACHER" }, mod)).toBe(false);
  });
  it("allows an admin who is not the owner", () => {
    expect(canManageModule({ id: "a1", role: "ADMIN" }, mod)).toBe(true);
  });
});

describe("diffWords", () => {
  it("splits incoming words into update / create / delete", () => {
    const r = diffWords(["a", "b"], [{ id: "a" }, { answer: "new" } as { id?: string }]);
    expect(r.toUpdate.map((w) => w.id)).toEqual(["a"]);
    expect(r.toCreate).toHaveLength(1);
    expect(r.toDeleteIds).toEqual(["b"]);
  });
  it("returns empty sets for empty input", () => {
    expect(diffWords([], [])).toEqual({ toUpdate: [], toCreate: [], toDeleteIds: [] });
  });
  it("keeps a word with the same id and a changed answer as an update (typo fix)", () => {
    const r = diffWords(["a"], [{ id: "a", answer: "FIXED" }]);
    expect(r.toUpdate).toEqual([{ id: "a", answer: "FIXED" }]);
    expect(r.toCreate).toEqual([]);
    expect(r.toDeleteIds).toEqual([]);
  });
  it("treats an unknown id as a new word", () => {
    const r = diffWords(["a"], [{ id: "zzz" }]);
    expect(r.toUpdate).toEqual([]);
    expect(r.toCreate).toHaveLength(1);
    expect(r.toDeleteIds).toEqual(["a"]);
  });
});

describe("findUnplacedWords", () => {
  const w = (answer: string) => ({
    answer, clue: "c", direction: "across" as const, row: 0, col: 0, number: 1, source: "AI" as const,
  });
  const layout: LayoutData = { width: 5, height: 5, cells: [], words: [w("KUALA")] };
  it("returns answers missing from the layout", () => {
    expect(findUnplacedWords([{ answer: "KUALA" }, { answer: "Hanoi" }], layout)).toEqual(["Hanoi"]);
  });
  it("returns [] when all are placed", () => {
    expect(findUnplacedWords([{ answer: "kuala" }], layout)).toEqual([]);
  });
});
