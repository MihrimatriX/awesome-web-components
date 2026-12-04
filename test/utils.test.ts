import { describe, expect, it } from "vitest";
import { clockParts } from "../src/components/clocks/clock";
import { cssSize, mapRange, toInt, toNumber } from "../src/components/core/utils";

describe("toNumber", () => {
  it("parses strings and clamps", () => {
    expect(toNumber("2.5", 1, 0, 2)).toBe(2);
    expect(toNumber(-1, 1, 0, 2)).toBe(0);
  });

  it("falls back on non-finite input", () => {
    expect(toNumber(Number.NaN, 7)).toBe(7);
    expect(toNumber(Number.POSITIVE_INFINITY, 7)).toBe(7);
    expect(toNumber("abc", 7)).toBe(7);
    expect(toNumber(undefined, 7)).toBe(7);
  });

  it("rounds with toInt", () => {
    expect(toInt(2.6, 0)).toBe(3);
  });
});

describe("cssSize", () => {
  it("reads numbers as pixels and passes strings through", () => {
    expect(cssSize(12)).toBe("12px");
    expect(cssSize("50vh")).toBe("50vh");
    expect(cssSize(undefined)).toBeUndefined();
  });
});

describe("mapRange", () => {
  it("maps and clamps", () => {
    expect(mapRange(5, 0, 10, 0, 100)).toBe(50);
    expect(mapRange(20, 0, 10, 0, 100)).toBe(100);
  });
});

describe("clockParts", () => {
  const date = new Date("2026-01-01T13:05:09Z");

  it("formats 24 and 12 hour clocks in a given zone", () => {
    expect(clockParts(date, true, true, "UTC")).toEqual(["13", "05", "09"]);
    expect(clockParts(date, false, false, "UTC")).toEqual(["01", "05"]);
    expect(clockParts(date, true, true, "Europe/Istanbul")).toEqual(["16", "05", "09"]);
  });

  it("renders zeros before the first client render", () => {
    expect(clockParts(null, true, true)).toEqual(["00", "00", "00"]);
  });
});
