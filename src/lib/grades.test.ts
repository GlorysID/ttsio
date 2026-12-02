import { describe, expect, it } from "vitest";
import { GRADE_VALUES, compareGrades, gradeLabel, normalizeGrade, schoolLevel } from "./grades";

describe("grades", () => {
  it("covers SD 1-6, SMP 7-9, SMA/SMK 10-12", () => {
    expect(GRADE_VALUES).toHaveLength(12);
    expect(schoolLevel("VI")).toBe("SD");
    expect(schoolLevel("VII")).toBe("SMP");
    expect(schoolLevel("IX")).toBe("SMP");
    expect(schoolLevel("X")).toBe("SMA/SMK");
    expect(gradeLabel("XII")).toBe("Kelas XII (SMA/SMK)");
  });

  it("normalizes module and class spellings to the same value", () => {
    expect(normalizeGrade("Kelas IX")).toBe("IX");
    expect(normalizeGrade(" kelas x ")).toBe("X");
    expect(normalizeGrade("VII")).toBe("VII");
    expect(normalizeGrade("XIII")).toBeNull();
    expect(normalizeGrade(null)).toBeNull();
  });

  it("sorts numerically, not alphabetically", () => {
    expect(["X", "IX", "II", "VII", "XII", "VIII", "I"].sort(compareGrades)).toEqual([
      "I", "II", "VII", "VIII", "IX", "X", "XII",
    ]);
  });
});

import { buildModulePrompt } from "./ai/prompts";

describe("AI prompt school level", () => {
  const input = { topic: "Fotosintesis", subject: "IPA", difficulty: "MEDIUM" as const };
  it("names the school level of the chosen grade", () => {
    expect(buildModulePrompt({ ...input, grade: "Kelas X" })).toContain("Kelas X (SMA/SMK)");
    expect(buildModulePrompt({ ...input, grade: "Kelas IV" })).toContain("Kelas IV (SD)");
    expect(buildModulePrompt({ ...input, grade: "Kelas IX" })).toContain("Kelas IX (SMP)");
  });
});
