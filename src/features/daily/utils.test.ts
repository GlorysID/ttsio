import { describe, expect, it } from "vitest";
import { pickTodayChallenge } from "./utils";

const row = (id: string, o: Partial<{ date: string; isActive: boolean; classId: string | null }> = {}) => ({
  id,
  date: "2026-11-25",
  isActive: true,
  classId: null as string | null,
  ...o,
});

describe("pickTodayChallenge", () => {
  it("prefers the class row over the global row", () => {
    const r = pickTodayChallenge([row("g"), row("c", { classId: "k1" })], "2026-11-25", ["k1"]);
    expect(r?.id).toBe("c");
  });
  it("ignores inactive rows", () => {
    expect(pickTodayChallenge([row("a", { isActive: false })], "2026-11-25", [])).toBeNull();
  });
  it("ignores other dates", () => {
    expect(pickTodayChallenge([row("a", { date: "2026-11-26" })], "2026-11-25", [])).toBeNull();
  });
  it("ignores classes the student is not in", () => {
    expect(pickTodayChallenge([row("a", { classId: "k2" })], "2026-11-25", ["k1"])).toBeNull();
  });
  it("returns null for empty input", () => {
    expect(pickTodayChallenge([], "2026-11-25", [])).toBeNull();
  });
});
