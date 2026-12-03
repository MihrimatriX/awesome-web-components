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

export function pointerPosition(event: PointerEvent, element: Element): Point {
  const rect = element.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

export function observeElementResize(element: Element, callback: () => void): () => void {
  const observer = new ResizeObserver(() => callback());
  observer.observe(element);
  return () => observer.disconnect();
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

  if (quality && quality !== "auto" && quality in FIXED_BUDGETS) {
    const budget = FIXED_BUDGETS[quality];
    return { dpr: Math.min(deviceRatio, budget.dpr), density: budget.density };
  }

  const area = width * height;
  const density = clamp(area / (900 * 420), 0.35, 1);
  const dprCap = width < 640 ? 1.5 : 2;
  return { dpr: Math.min(deviceRatio, dprCap), density };
}
