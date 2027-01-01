import { clamp } from "../core/utils";

export type Rgb = readonly [number, number, number];

/** A heart carved from a smooth solid: surface directions per pixel, ready to be lit in any colour. */
export interface Sculpture {
  size: number;
  /** x, y, z of the surface normal for every pixel (right, up, towards the viewer). */
  normals: Float32Array;
  /** How much of every pixel the heart covers (0–1). */
  cover: Float32Array;
}

/** Half the width of the square the heart is carved in, and how far its middle sits above 0. */
const EXTENT = 1.26;
const RISE = 0.13;
/** Coarse steps along one line of sight. */
const STEPS = 12;
/** Distance between the samples inside the outline, in pixels. */
const BLOCK = 4;

const WHITE: Rgb = [255, 255, 255];

export const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];
export const rgba = ([r, g, b]: Rgb, alpha = 1) =>
  `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;

/**
 * The classic heart surface with its cube root taken, which keeps the slope clean everywhere;
 * below 0 is inside. Depth counts for less than in the original, so the heart is plumper.
 */
function solid(x: number, depth: number, z: number): number {
  const y2 = depth * depth * 1.7;
  const x2 = x * x;
  return x2 + y2 + z * z - 1 - z * Math.cbrt(x2 + 0.05 * y2);
}

/** The depth along the view at which the surface starts, or NaN beside the heart. */
function findSurface(sx: number, sz: number, c: number, s: number): number {
  const at = (d: number) => solid(sx * c + d * s, d * c - sx * s, sz);
  const stride = 1.9 / STEPS;
  let inside = Number.NaN;
  let closest = 0;
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= STEPS; i += 1) {
    const d = 1.15 - i * stride;
    const value = at(d);
    if (value < least) {
      least = value;
      closest = d;
    }
    if (value < 0) {
      inside = d;
      break;
    }
    // Past the closest point and far from the surface: this ray misses.
    if (value > least + 0.25) break;
  }
  if (Number.isNaN(inside)) {
    if (least > 0.08) return Number.NaN;
    // The ray may have grazed the heart between two steps.
    for (let reach = stride / 2; reach > 0.004 && least >= 0; reach /= 2) {
      const middle = closest;
      for (const d of [middle - reach, middle + reach]) {
        const value = at(d);
        if (value < least) {
          least = value;
          closest = d;
        }
      }
    }
    if (least >= 0) return Number.NaN;
    inside = closest;
  }
  let outside = inside + stride;
  for (let k = 0; k < 8; k += 1) {
    const half = (inside + outside) / 2;
    if (at(half) < 0) inside = half;
    else outside = half;
  }
  return inside;
}

/** Carves the heart turned by `yaw` radians, seen from the front, `size` pixels square. */
export function sculpt(size: number, yaw: number): Sculpture {
  const normals = new Float32Array(size * size * 3);
  const cover = new Float32Array(size * size);
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const unit = (EXTENT * 2) / size;
  const toX = (column: number) => (column + 0.5) * unit - EXTENT;
  const toZ = (row: number) => EXTENT + RISE - (row + 0.5) * unit;

  const writeNormal = (out: Float32Array, index: number, sx: number, sz: number, d: number) => {
    const e = 0.004;
    const at = (x: number, z: number, depth: number) =>
      solid(x * c + depth * s, depth * c - x * s, z);
    const nx = at(sx + e, sz, d) - at(sx - e, sz, d);
    const ny = at(sx, sz + e, d) - at(sx, sz - e, d);
    const nz = at(sx, sz, d + e) - at(sx, sz, d - e);
    const length = Math.hypot(nx, ny, nz) || 1;
    out[index * 3] = nx / length;
    out[index * 3 + 1] = ny / length;
    out[index * 3 + 2] = nz / length;
  };

  // The surface is smooth, so a coarse grid of samples is enough inside the outline.
  const grid = Math.ceil((size - 1) / BLOCK) + 1;
  const coarse = new Float32Array(grid * grid * 3);
  const solidCorner = new Uint8Array(grid * grid);
  for (let row = 0; row < grid; row += 1) {
    for (let column = 0; column < grid; column += 1) {
      const sx = toX(column * BLOCK);
      const sz = toZ(row * BLOCK);
      const d = findSurface(sx, sz, c, s);
      if (Number.isNaN(d)) continue;
      solidCorner[row * grid + column] = 1;
      writeNormal(coarse, row * grid + column, sx, sz, d);
    }
  }

  /** Pixels on the outline take nine finer samples each, so it looks smooth. */
  const carveEdge = (column: number, row: number) => {
    let hits = 0;
    let hitX = 0;
    let hitZ = 0;
    let depth = 0;
    for (let k = 0; k < 9; k += 1) {
      const sx = toX(column + ((k % 3) - 1) / 3);
      const sz = toZ(row + (Math.floor(k / 3) - 1) / 3);
      const d = findSurface(sx, sz, c, s);
      if (Number.isNaN(d)) continue;
      hits += 1;
      if (hits === 1 || k === 4) {
        hitX = sx;
        hitZ = sz;
        depth = d;
      }
    }
    if (hits === 0) return;
    cover[row * size + column] = hits / 9;
    writeNormal(normals, row * size + column, hitX, hitZ, depth);
  };

  let above = new Uint8Array(grid);
  for (let gridRow = 0; gridRow < grid - 1; gridRow += 1) {
    const edges = new Uint8Array(grid);
    for (let gridColumn = 0; gridColumn < grid - 1; gridColumn += 1) {
      const a = gridRow * grid + gridColumn;
      const b = a + grid;
      const corners = solidCorner[a]! + solidCorner[a + 1]! + solidCorner[b]! + solidCorner[b + 1]!;
      const left = gridColumn * BLOCK;
      const top = gridRow * BLOCK;
      if (corners > 0 && corners < 4) edges[gridColumn] = 1;
      // The tip of the heart is finer than the grid, so look below the outline as well.
      const tip =
        corners === 0 &&
        (above[gridColumn]! > 0 || above[gridColumn + 1]! > 0 || (above[gridColumn - 1] ?? 0) > 0);
      if (corners === 0 && !tip) continue;

      for (let row = top; row < Math.min(size, top + BLOCK); row += 1) {
        for (let column = left; column < Math.min(size, left + BLOCK); column += 1) {
          const index = row * size + column;
          if (corners < 4) {
            carveEdge(column, row);
            continue;
          }
          const u = (column - left) / BLOCK;
          const v = (row - top) / BLOCK;
          cover[index] = 1;
          for (let axis = 0; axis < 3; axis += 1) {
            const upper = coarse[a * 3 + axis]! * (1 - u) + coarse[(a + 1) * 3 + axis]! * u;
            const lower = coarse[b * 3 + axis]! * (1 - u) + coarse[(b + 1) * 3 + axis]! * u;
            normals[index * 3 + axis] = upper * (1 - v) + lower * v;
          }
        }
      }
    }
    above = edges;
  }
  return { size, normals, cover };
}

/** The same heart turned the other way: its mirror image, without carving it again. */
export function mirror({ size, normals, cover }: Sculpture): Sculpture {
  const flipped: Sculpture = {
    size,
    normals: new Float32Array(normals.length),
    cover: new Float32Array(cover.length),
  };
  for (let index = 0; index < cover.length; index += 1) {
    const column = index % size;
    const from = index - column + size - 1 - column;
    flipped.cover[index] = cover[from]!;
    flipped.normals[index * 3] = -normals[from * 3]!;
    flipped.normals[index * 3 + 1] = normals[from * 3 + 1]!;
    flipped.normals[index * 3 + 2] = normals[from * 3 + 2]!;
  }
  return flipped;
}

const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Lights a carved heart like glazed ceramic in a bright room, in any colour. */
export function glaze(
  { size, normals, cover }: Sculpture,
  color: Rgb,
  room: Rgb,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const image = ctx.createImageData(size, size);
  const { data } = image;
  const dark = mix(color, [58, 0, 46], 0.62);
  const bright = mix(color, WHITE, 0.2);
  const bounce = mix(color, room, 0.5);

  for (let i = 0; i < cover.length; i += 1) {
    const alpha = cover[i]!;
    if (alpha === 0) continue;
    const nx = normals[i * 3]!;
    const ny = normals[i * 3 + 1]!;
    const nz = normals[i * 3 + 2]!;

    const key = nx * -0.46 + ny * 0.66 + nz * 0.6;
    const body = smoothstep(-0.55, 0.95, key);
    let tone = body < 0.6 ? mix(dark, color, body / 0.6) : mix(color, bright, (body - 0.6) / 0.4);

    // Light that comes back from the floor, and the thin bright edge of a glazed surface.
    const below = smoothstep(0.25, 0.95, -ny * 0.85 + nx * 0.3) * (1 - nz * 0.55);
    const rim = (1 - clamp(nz, 0, 1)) ** 2.6;
    tone = mix(tone, bounce, clamp(below * 0.5 + rim * 0.34, 0, 0.8));

    // Reflections: a soft window up left, a hot spot inside it, a faint strip at the right.
    const rx = 2 * nz * nx;
    const ry = 2 * nz * ny;
    const rz = 2 * nz * nz - 1;
    const glow = clamp(rx * -0.52 + ry * 0.66 + rz * 0.54, 0, 1);
    // Mostly on the left lobe: two equal spots side by side would read as a pair of eyes.
    const lobe = 1 - 0.86 * smoothstep(0.4, 0.56, ((i % size) + 0.5) / size);
    const shine = 0.34 * glow ** 7 + 0.82 * lobe * smoothstep(0.935, 0.98, glow);
    const strip =
      0.3 *
      smoothstep(0.62, 0.74, rx) *
      (1 - smoothstep(0.84, 0.95, rx)) *
      smoothstep(-0.5, 0.3, ry);
    tone = mix(tone, WHITE, clamp(shine + strip, 0, 0.96));

    data[i * 4] = tone[0];
    data[i * 4 + 1] = tone[1];
    data[i * 4 + 2] = tone[2];
    data[i * 4 + 3] = alpha * 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Sizes of the sprites relative to the carved square, for placing them. */
export const HEART_SPAN = 2.28 / (EXTENT * 2);
