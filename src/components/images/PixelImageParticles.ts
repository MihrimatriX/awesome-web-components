export const FIELDS = [
  "x",
  "y",
  "vx",
  "vy",
  "homeX",
  "homeY",
  "cloudX",
  "cloudY",
  "delay",
  "depth",
  "red",
  "green",
  "blue",
  "toRed",
  "toGreen",
  "toBlue",
] as const;

export type Pixels = Record<(typeof FIELDS)[number], Float32Array> & {
  color: Uint32Array;
  /** Cell of the picture a pixel shows. */
  cell: Uint32Array;
};

export function createPixels(size: number): Pixels {
  const pixels = { color: new Uint32Array(size), cell: new Uint32Array(size) } as Pixels;
  for (const field of FIELDS) pixels[field] = new Float32Array(size);
  return pixels;
}

/** Roughly normal distribution between -1 and 1. */
export const scatter = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1;

const pack = (r: number, g: number, b: number) =>
  ((255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;

/** Extra light for pixels away from home, so dark ones stay visible against the background. */
export const packLit = (r: number, g: number, b: number, light: number) =>
  pack(
    Math.min(255, r + (r * 0.3 + 16) * light),
    Math.min(255, g + (g * 0.3 + 14) * light),
    Math.min(255, b + (b * 0.3 + 24) * light),
  );

/** A pixel lifted off the picture: brighter and a little paler, without leaving its hue. */
export function packRaised(r: number, g: number, b: number, height: number): number {
  const gain = Math.min(1 + height * 0.55, 255 / Math.max(r, g, b, 1));
  const pale = height * 0.16;
  const raise = (value: number) => value * gain + (255 - value * gain) * pale;
  return pack(raise(r), raise(g), raise(b));
}

/** Indexes from dark to bright, with a little noise so flat areas do not move as blocks. */
export function byBrightness(count: number, brightness: (index: number) => number): Uint32Array {
  const keys = new Float32Array(count);
  for (let i = 0; i < count; i += 1) keys[i] = brightness(i) + Math.random() * 14;
  return Uint32Array.from(keys.keys()).sort((a, b) => keys[a]! - keys[b]!);
}

/** Cells that get a pixel: the see-through parts of a picture stay empty. */
export function visibleCells(data: Uint8ClampedArray | null, total: number): Uint32Array {
  const all = Uint32Array.from({ length: total }, (_, i) => i);
  if (!data) return all;
  const visible = all.filter((i) => data[i * 4 + 3]! > 100);
  return visible.length > 0 ? visible : all;
}
