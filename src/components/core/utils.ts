import type { CssSize, Quality } from "./types";

export const COMPONENT_ROOT_CLASS = "mxac-root";

export const TAU = Math.PI * 2;

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function cssSize(value: CssSize | undefined): string | undefined {
  return typeof value === "number" ? `${value}px` : value;
}

export function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

/**
 * Repeatable random numbers (0–1). Use it for anything random that is rendered as markup:
 * `Math.random()` there gives the server and the browser different HTML.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Reads a numeric prop defensively: strings from form inputs, NaN and Infinity
 * fall back to `fallback`, and the result is clamped to `[min, max]`.
 */
export function toNumber(
  value: unknown,
  fallback: number,
  min = -Infinity,
  max = Infinity,
): number {
  const number = typeof value === "string" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number)) return fallback;
  return clamp(number, min, max);
}

/** Like `toNumber`, rounded to a whole number. */
export function toInt(value: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  return Math.round(toNumber(value, fallback, min, max));
}

export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  const pct = (clamp(value, inMin, inMax) - inMin) / (inMax - inMin);
  return outMin + pct * (outMax - outMin);
}

export interface Point {
  x: number;
  y: number;
}

/** Pointer position inside an element, from -1 (left / top) to 1 (right / bottom). */
export function pointerOffset(event: PointerEvent, element: Element): Point {
  const rect = element.getBoundingClientRect();
  return {
    x: clamp(((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1),
    y: clamp(((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1),
  };
}

/** The 360 hues at one saturation / lightness, so frames don't build colour strings. */
export function hueColors(saturation: number, lightness: number): readonly string[] {
  return Array.from({ length: 360 }, (_, hue) => `hsl(${hue}, ${saturation}%, ${lightness}%)`);
}

/** Wraps any number (negative or past 360) to a whole index into `hueColors`. */
export function hueIndex(hue: number): number {
  return ((Math.floor(hue) % 360) + 360) % 360;
}

export interface RenderBudget {
  /** Device pixel ratio the surface renders at. */
  dpr: number;
  /** Multiplier for particle / object counts, between 0.35 and 1. */
  density: number;
}

const FIXED_BUDGETS: Record<Exclude<Quality, "auto">, RenderBudget> = {
  low: { dpr: 1, density: 0.45 },
  medium: { dpr: 1.5, density: 0.75 },
  high: { dpr: 2, density: 1 },
};

/**
 * Most device pixels one surface may have. Past this a full-screen hero on a 4K or
 * retina display spends its frame filling pixels nobody can tell apart.
 */
const MAX_PIXELS_AUTO = 2560 * 1440;
const MAX_PIXELS_FIXED = 3840 * 2160;

function capPixels(dpr: number, area: number, maxPixels: number): number {
  return Math.min(dpr, Math.sqrt(maxPixels / Math.max(1, area)));
}

/**
 * Turns a quality setting into a pixel ratio and a particle multiplier. `"auto"`
 * scales with the box area so a phone-sized box draws fewer, cheaper particles
 * while a desktop hero keeps the full effect.
 */
export function renderBudget(
  quality: Quality | undefined,
  width: number,
  height: number,
): RenderBudget {
  const deviceRatio = window.devicePixelRatio || 1;
  const area = width * height;

  if (quality && quality !== "auto" && quality in FIXED_BUDGETS) {
    const budget = FIXED_BUDGETS[quality];
    const dpr = Math.min(deviceRatio, budget.dpr);
    return { dpr: capPixels(dpr, area, MAX_PIXELS_FIXED), density: budget.density };
  }

  const density = clamp(area / (900 * 420), 0.35, 1);
  const dprCap = width < 640 ? 1.5 : 2;
  return { dpr: capPixels(Math.min(deviceRatio, dprCap), area, MAX_PIXELS_AUTO), density };
}

/** Dark or white, whichever reads better on a colour. */
export function readableOn(color: string): string {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color.trim())?.[1];
  // Named, rgb() and other colours are left to the browser: lightness snaps to 0 or 100.
  if (!hex) return `lch(from ${color} calc((60 - l) * infinity) 0 0)`;
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((at) => {
    const channel = Number.parseInt(full.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.26 ? "#16130f" : "#ffffff";
}
