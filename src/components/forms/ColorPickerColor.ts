import { clamp } from "../core/utils";

export interface Hsv {
  /** Degrees. May run past 0 or 360, so the ring turns the short way from one colour to the next. */
  h: number;
  /** 0–1 */
  s: number;
  /** 0–1 */
  v: number;
}

export type Rgb = readonly [red: number, green: number, blue: number];

export const INK = "#14161c";

/** Reads `#abc`, `#aabbcc`, both without `#`, `rgb(1, 2, 3)` and `1 2 3`. */
export function parseColor(text: unknown): Rgb | undefined {
  if (typeof text !== "string") return undefined;
  const value = text.trim().toLowerCase();
  const hex = /^#?([\da-f]{3}|[\da-f]{6})$/.exec(value)?.[1];
  if (hex) {
    const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
    const number = Number.parseInt(full, 16);
    return [number >> 16, (number >> 8) & 255, number & 255];
  }
  const parts = /^(?:rgba?\()?\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)?$/.exec(value);
  if (!parts) return undefined;
  const rgb = parts.slice(1, 4).map(Number) as [number, number, number];
  return rgb.every((channel) => channel <= 255) ? rgb : undefined;
}

export const toHex = (rgb: Rgb) =>
  `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;

/** 0 up to, but not including, 360. */
export const wholeHue = (h: number) => ((h % 360) + 360) % 360;

export function toRgb({ h, s, v }: Hsv): Rgb {
  const channel = (offset: number) => {
    const k = (offset + wholeHue(h) / 60) % 6;
    return Math.round(255 * (v - v * s * clamp(Math.min(k, 4 - k), 0, 1)));
  };
  return [channel(5), channel(3), channel(1)];
}

/** Greys have no hue and black has no saturation: those are taken from `previous`, so the handles stay put. */
export function toHsv([red, green, blue]: Rgb, previous?: Hsv): Hsv {
  const max = Math.max(red, green, blue);
  const spread = max - Math.min(red, green, blue);
  if (max === 0) return { h: previous?.h ?? 0, s: previous?.s ?? 0, v: 0 };
  if (spread === 0) return { h: previous?.h ?? 0, s: 0, v: max / 255 };
  let h = (red - green) / spread + 4;
  if (max === red) h = ((green - blue) / spread + 6) % 6;
  else if (max === green) h = (blue - red) / spread + 2;
  h *= 60;
  // The turn of the ring closest to where it stands.
  if (previous) h += Math.round((previous.h - h) / 360) * 360;
  return { h, s: spread / max, v: max / 255 };
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((channel) => {
    const part = channel / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or ink, whichever reads better on the colour, and by how much. */
export function textOn(rgb: Rgb): { color: string; contrast: number } {
  const light = luminance(rgb) + 0.05;
  const onWhite = 1.05 / light;
  const onInk = light / (luminance(parseColor(INK)!) + 0.05);
  return onWhite >= onInk
    ? { color: "#ffffff", contrast: onWhite }
    : { color: INK, contrast: onInk };
}

const mix = (rgb: Rgb, other: number, amount: number) =>
  rgb.map((channel) => channel + (other - channel) * amount) as unknown as Rgb;

/** From light to dark, the colour itself in the middle. */
export function shadesOf(rgb: Rgb): string[] {
  return [
    ...[0.78, 0.55, 0.28].map((amount) => toHex(mix(rgb, 255, amount))),
    toHex(rgb),
    ...[0.24, 0.46, 0.68].map((amount) => toHex(mix(rgb, 8, amount))),
  ];
}
