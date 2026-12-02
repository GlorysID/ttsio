import { describe, expect, it } from "vitest";
import { activeModuleWhere, countStudents } from "./counts";

describe("activeModuleWhere", () => {
  it("is published-only and scoped to the teacher", () => {
    expect(activeModuleWhere("t1", false)).toEqual({ status: "PUBLISHED", createdById: "t1" });
  });
  it("is published-only across everything for admin", () => {
    expect(activeModuleWhere("a1", true)).toEqual({ status: "PUBLISHED" });
  });
});

describe("countStudents", () => {
  it("counts a student in two classes once", () => {
    expect(countStudents([{ userId: "s1" }, { userId: "s2" }, { userId: "s1" }])).toBe(2);
  });
});
