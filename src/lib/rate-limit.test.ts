import { describe, expect, it } from "vitest";

import { rateLimit, rateLimitSize } from "./rate-limit";

describe("rateLimit", () => {
  it("allows N, blocks N+1, resets after the window", () => {
    const key = "t1";
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 1000, 0)).toBe(true);
    expect(rateLimit(key, 3, 1000, 500)).toBe(false);
    expect(rateLimit(key, 3, 1000, 1001)).toBe(true);
  });

  it("keeps keys independent", () => {
    expect(rateLimit("a", 1, 1000, 0)).toBe(true);
    expect(rateLimit("b", 1, 1000, 0)).toBe(true);
    expect(rateLimit("a", 1, 1000, 1)).toBe(false);
  });

  it("evicts expired keys once the map grows large", () => {
    for (let i = 0; i < 1200; i++) rateLimit(`bulk${i}`, 1, 1000, 0);
    expect(rateLimitSize()).toBeGreaterThan(1200);
    rateLimit("later", 1, 1000, 5000);
    expect(rateLimitSize()).toBe(1);
  });
});
