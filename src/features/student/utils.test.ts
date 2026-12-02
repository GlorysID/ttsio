import { describe, expect, it } from "vitest";
import { isModuleLocked } from "./utils";

const mods = [
  { id: "a", status: "done" },
  { id: "b", status: "current" },
  { id: "c", status: "locked" },
] as const;

describe("isModuleLocked", () => {
  it("rejects a locked module for a student", () => {
    expect(isModuleLocked("STUDENT", [...mods], "c", [])).toBe(true);
  });
  it("allows current and passed modules", () => {
    expect(isModuleLocked("STUDENT", [...mods], "b", [])).toBe(false);
    expect(isModuleLocked("STUDENT", [...mods], "a", [])).toBe(false);
  });
  it("allows today's daily-challenge module even when locked", () => {
    expect(isModuleLocked("STUDENT", [...mods], "c", ["x", "c"])).toBe(false);
  });
  it("never locks staff", () => {
    expect(isModuleLocked("TEACHER", [...mods], "c", [])).toBe(false);
    expect(isModuleLocked("ADMIN", [...mods], "c", [])).toBe(false);
  });
  it("does not lock a module outside the student's list (visibility is canStudentPlay's job)", () => {
    expect(isModuleLocked("STUDENT", [...mods], "zzz", [])).toBe(false);
  });
});
