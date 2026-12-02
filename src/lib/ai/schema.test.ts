import { describe, expect, it } from "vitest";
import { GenerateModuleInputSchema } from "./schema";

const base = { topic: "Fotosintesis", subject: "IPA", grade: "7", difficulty: "EASY" as const };

describe("GenerateModuleInputSchema caps", () => {
  it("rejects count above 20 and accepts 10", () => {
    expect(GenerateModuleInputSchema.safeParse({ ...base, count: 100 }).success).toBe(false);
    expect(GenerateModuleInputSchema.safeParse({ ...base, count: 10 }).success).toBe(true);
  });
  it("rejects count below 5 and non-integers", () => {
    expect(GenerateModuleInputSchema.safeParse({ ...base, count: 4 }).success).toBe(false);
    expect(GenerateModuleInputSchema.safeParse({ ...base, count: 7.5 }).success).toBe(false);
  });
  it("rejects a 500-char topic", () => {
    expect(GenerateModuleInputSchema.safeParse({ ...base, topic: "a".repeat(500) }).success).toBe(false);
  });
});
