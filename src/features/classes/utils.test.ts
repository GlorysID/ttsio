import { describe, expect, it } from "vitest";
import { firstParam, generateJoinCode, generateTempPassword } from "./utils";

const ALPHABET = /^[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789]+$/;

describe("generateTempPassword", () => {
  it("defaults to 10 chars and honours a custom length", () => {
    expect(generateTempPassword()).toHaveLength(10);
    expect(generateTempPassword(14)).toHaveLength(14);
  });
  it("uses only the look-alike-free alphabet", () => {
    for (let i = 0; i < 50; i++) expect(generateTempPassword()).toMatch(ALPHABET);
  });
  it("differs between calls", () => {
    expect(generateTempPassword()).not.toBe(generateTempPassword());
  });
});

describe("generateJoinCode", () => {
  it("is 6 uppercase chars from the no-look-alike alphabet", () => {
    for (let i = 0; i < 50; i++) {
      const code = generateJoinCode();
      expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
      expect(code).toBe(code.toUpperCase());
    }
  });
  it("differs between calls", () => {
    expect(generateJoinCode()).not.toBe(generateJoinCode());
  });
});

describe("firstParam", () => {
  it("takes the first of repeated params", () => {
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam("a")).toBe("a");
    expect(firstParam(undefined)).toBeUndefined();
  });
});
