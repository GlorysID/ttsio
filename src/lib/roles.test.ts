import { describe, expect, it } from "vitest";
import { isStaff } from "./roles";

describe("isStaff", () => {
  it("is true only for TEACHER and ADMIN", () => {
    expect(isStaff("TEACHER")).toBe(true);
    expect(isStaff("ADMIN")).toBe(true);
    expect(isStaff("STUDENT")).toBe(false);
    expect(isStaff(null)).toBe(false);
    expect(isStaff(undefined)).toBe(false);
  });
});
