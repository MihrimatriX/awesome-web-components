import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as library from "../src/components";
import { CATEGORIES } from "../src/showcase/types";
import { showcaseItems } from "../src/showcaseItems";

const exported = Object.entries(library)
  .filter(([name, value]) => typeof value === "function" && /^[A-Z]/.test(name))
  .map(([name]) => name)
  .sort();

const unique = (values: readonly string[]) => new Set(values).size === values.length;

describe("catalogue", () => {
  it("lists every exported component exactly once", () => {
    expect(showcaseItems.map((item) => item.exportName).sort()).toEqual(exported);
    expect(unique(showcaseItems.map((item) => item.slug))).toBe(true);
  });

  it("has a picture of every component (npm run posters)", () => {
    const missing = showcaseItems.filter(({ slug }) => !existsSync(`public/posters/${slug}.webp`));
    expect(missing.map((item) => item.slug)).toEqual([]);
  });

  it("has something in every category", () => {
    const used = new Set(showcaseItems.map((item) => item.category));
    expect(CATEGORIES.filter((category) => !used.has(category))).toEqual([]);
  });

  it.each(showcaseItems.map((item) => [item.exportName, item] as const))(
    "%s has controls that match their defaults",
    (_, { props, preview = {} }) => {
      expect(unique(props.map((prop) => prop.name))).toBe(true);

      for (const { name, control, defaultValue } of props) {
        const value = name in preview ? preview[name] : defaultValue;
        if (control?.kind === "range" && value !== undefined) {
          expect(value, name).toBeGreaterThanOrEqual(control.min);
          expect(value, name).toBeLessThanOrEqual(control.max);
        }
        if (control?.kind === "select") expect(control.options, name).toContain(value);
        // The browser's colour input shows black for anything else.
        if (control?.kind === "color") expect(value, name).toMatch(/^#[0-9a-f]{6}$/i);
      }
    },
  );
});
