import type { ComponentType } from "react";

export type PropValue = string | number | boolean | string[] | undefined;

export type PropControl =
  | { kind: "range"; min: number; max: number; step: number }
  | { kind: "boolean" }
  | { kind: "text" }
  | { kind: "color" }
  | { kind: "select"; options: string[] };

export interface PropDoc {
  name: string;
  type: string;
  /** Shown in the table. */
  defaultLabel: string;
  /** Used by the live controls when the preview has no value yet. */
  defaultValue?: PropValue;
  description: string;
  control?: PropControl;
}

export type ShowcaseType = "Canvas" | "CSS" | "DOM" | "DOM + Canvas" | "SVG" | "Three.js";

/** In the order the catalogue shows them. */
export const CATEGORIES = [
  "Kart",
  "Buton",
  "Menü",
  "Form",
  "Metin",
  "Slider",
  "Görsel",
  "Kaydırma",
  "İmleç",
  "Arka plan",
  "Döngü",
  "Yükleyici",
  "Çizim",
  "Saat ve sayaç",
  "Oyun",
  "3D sahne",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type SharedProp = "speed" | "quality" | "paused";

export interface ShowcaseItem {
  slug: string;
  title: string;
  /** Turkish name, also searchable. */
  original: string;
  exportName: string;
  type: ShowcaseType;
  category: Category;
  description: string;
  hint?: string;
  // biome-ignore lint/suspicious/noExplicitAny: one generic preview renders every component
  Component: ComponentType<any>;
  /** Component-specific props (the shared ones come from `shared`). */
  props: PropDoc[];
  /** Shared motion props the component accepts. Defaults to all for Canvas and Three.js. */
  shared?: readonly SharedProp[];
  /** Values the preview starts with. */
  preview?: Record<string, PropValue>;
}

export const range = (min: number, max: number, step: number): PropControl => ({
  kind: "range",
  min,
  max,
  step,
});

/** A prop without a live control: callbacks, arrays of objects, nodes. */
export const docProp = (
  name: string,
  type: string,
  defaultLabel: string,
  description: string,
): PropDoc => ({ name, type, defaultLabel, description });

export const numberProp = (
  name: string,
  defaultValue: number,
  [min, max, step]: readonly [number, number, number],
  description: string,
): PropDoc => ({
  name,
  type: "number",
  defaultLabel: String(defaultValue),
  defaultValue,
  description,
  control: range(min, max, step),
});

export const boolProp = (name: string, defaultValue: boolean, description: string): PropDoc => ({
  name,
  type: "boolean",
  defaultLabel: String(defaultValue),
  defaultValue,
  description,
  control: { kind: "boolean" },
});

export const textProp = (name: string, defaultValue: string, description: string): PropDoc => ({
  name,
  type: "string",
  defaultLabel: defaultValue ? `"${defaultValue}"` : "—",
  defaultValue,
  description,
  control: { kind: "text" },
});

/** `defaultValue` must be a #rrggbb colour: the browser's colour input accepts nothing else. */
export const colorProp = (name: string, defaultValue: string, description: string): PropDoc => ({
  name,
  type: "string",
  defaultLabel: `"${defaultValue}"`,
  defaultValue,
  description,
  control: { kind: "color" },
});

export const selectProp = (
  name: string,
  defaultValue: string,
  options: string[],
  description: string,
): PropDoc => ({
  name,
  type: options.map((option) => `"${option}"`).join(" | "),
  defaultLabel: `"${defaultValue}"`,
  defaultValue,
  description,
  control: { kind: "select", options },
});

export const interactiveDoc = (description: string): PropDoc =>
  boolProp("interactive", true, description);
