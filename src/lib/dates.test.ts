import { describe, expect, it } from "vitest";
import { levelProgress, xpGain } from "./dates";

describe("xpGain", () => {
  it("gives nothing without a correct word, whatever the speed/streak", () => {
    expect(xpGain(0, 5, 10, 0, 7)).toBe(0);
  });
  it("adds the speed bonus when under the expected time", () => {
    expect(xpGain(5, 5, 100, 0, 0)).toBe(70);
  });
  it("adds the streak bonus but no speed bonus when slow", () => {
    expect(xpGain(5, 5, 400, 0, 3)).toBe(65);
  });
  it("clamps at 0 when hint penalty exceeds earnings", () => {
    expect(xpGain(1, 5, 10, 3, 0)).toBe(0);
  });
});

describe("levelProgress", () => {
  it("starts level 1 at 0 xp with a 100 xp band", () => {
    expect(levelProgress(0)).toEqual({ level: 1, current: 0, needed: 100, pct: 0 });
  });
  it("starts a new band exactly at a level boundary", () => {
    expect(levelProgress(100)).toEqual({ level: 2, current: 0, needed: 300, pct: 0 });
  });
  it("reports progress inside a band", () => {
    expect(levelProgress(250)).toEqual({ level: 2, current: 150, needed: 300, pct: 50 });
  });
  it("uses a stored level when given", () => {
    expect(levelProgress(550, 3)).toEqual({ level: 3, current: 150, needed: 500, pct: 30 });
  });
});

import { vi, afterEach } from "vitest";
import { liveStreak } from "./dates";

describe("liveStreak", () => {
  afterEach(() => vi.useRealTimers());
  const at = (iso: string) => vi.useFakeTimers().setSystemTime(new Date(iso));

  it("keeps the streak when last played today or yesterday (WIB)", () => {
    at("2026-12-02T05:00:00Z"); // 12:00 WIB
    expect(liveStreak("2026-12-02", 4)).toBe(4);
    expect(liveStreak("2026-12-01", 4)).toBe(4);
  });
  it("is 0 when last played before yesterday or never", () => {
    at("2026-12-02T05:00:00Z");
    expect(liveStreak("2026-11-30", 4)).toBe(0);
    expect(liveStreak(null, 4)).toBe(0);
  });
  it("uses the WIB day, not UTC", () => {
    at("2026-12-01T18:00:00Z"); // 01:00 WIB on 12-02
    expect(liveStreak("2026-12-01", 3)).toBe(3);
    expect(liveStreak("2026-11-30", 3)).toBe(0);
  });
});
