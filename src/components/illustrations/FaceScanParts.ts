import { clamp } from "../core/utils";
import { MIRROR_OFFSET, type Vec3 } from "./FaceScanModel";

// One round, in steps of 1/60 s: down, hold the finished mesh, back up, short rest.
const DOWN = 210;
const HOLD = 84;
const UP = 180;
const REST = 20;
const ROUND = DOWN + HOLD + UP + REST;

export const TOP = -1.4;
/** Low enough for the wall behind the face: seen from the camera the bar then clears the chin. */
export const BOTTOM = 1.3;
export const CAMERA = 4.2;
export const LIGHT: Vec3 = [-0.42, -0.5, 0.76];
export const FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** Landmarks with a depth reading: vertex, side of the label, height of the label. */
export const READINGS = [
  { vertex: 28 + MIRROR_OFFSET, side: -1, y: -0.94 },
  { vertex: 41 + MIRROR_OFFSET, side: -1, y: -0.06 },
  { vertex: 54 + MIRROR_OFFSET, side: -1, y: 0.8 },
  { vertex: 37, side: 1, y: -0.42 },
  { vertex: 8, side: 1, y: 0.4 },
  { vertex: 24, side: 1, y: 1.02 },
] as const;

/** Landmark chains that are drawn stronger, so the mesh reads as a face: right half only. */
export const FEATURES: ReadonlyArray<readonly number[]> = [
  [31, 32, 33, 34], // brow
  [35, 36, 37, 38, 39, 40, 35], // eye
  [31, 35, 48, 49, 50, 51, 9], // side of the nose
  [10, 55, 56, 54, 57, 12], // lips
  [11, 58, 54], // where they meet
];
/** The chains the dots pick out too: brow, eye and mouth. The nose shows by its shading. */
const DOTTED_FEATURES = [0, 1, 3, 4] as const;
export const mirror = (index: number) => (index < 16 ? index : index + MIRROR_OFFSET);

/** How close every dot is to an eye, a brow or the mouth, 0 to 1, so the dots read as a face. */
export function featureWeights(vertices: readonly Vec3[], dots: readonly Vec3[]): Float32Array {
  const lines = DOTTED_FEATURES.flatMap((chain) =>
    FEATURES[chain]!.slice(1).map((end, i) => {
      const a = vertices[FEATURES[chain]![i]!]!;
      const b = vertices[end]!;
      return { x: a[0], y: a[1], dx: b[0] - a[0], dy: b[1] - a[1] };
    }),
  );
  return Float32Array.from(dots, ([x, y]) => {
    let nearest = Number.POSITIVE_INFINITY;
    for (const line of lines) {
      const px = Math.abs(x) - line.x;
      const py = y - line.y;
      const t = clamp((px * line.dx + py * line.dy) / (line.dx ** 2 + line.dy ** 2), 0, 1);
      nearest = Math.min(nearest, Math.hypot(px - line.dx * t, py - line.dy * t));
    }
    return Math.exp(-((nearest / 0.03) ** 2));
  });
}

/** Hands out colours that canvas gradients accept: they throw on anything they cannot read. */
export function createPalette(ctx: CanvasRenderingContext2D) {
  const known = new Map<string, string>();
  return (color: string, fallback: string): string => {
    let readable = known.get(color);
    if (readable === undefined) {
      if (known.size > 40) known.clear();
      // An unreadable colour leaves the fill style as it was.
      ctx.fillStyle = "#010203";
      ctx.fillStyle = color;
      const first = ctx.fillStyle;
      ctx.fillStyle = "#030201";
      ctx.fillStyle = color;
      readable = first === ctx.fillStyle ? color : "";
      known.set(color, readable);
    }
    return readable || fallback;
  };
}

const easeInOut = (t: number) => 0.5 - Math.cos(Math.PI * clamp(t, 0, 1)) / 2;
export const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
/** Grows a little past full size before it settles. */
export const pop = (t: number) => {
  const x = clamp(t, 0, 1) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};
export const bell = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));

/** Where the bar is, 0 (above the face) to 1 (below it), and whether the mesh is complete. */
export function barAt(tick: number) {
  const t = tick % ROUND;
  if (t < DOWN) return { progress: easeInOut(t / DOWN), done: false };
  if (t < DOWN + HOLD) return { progress: 1, done: true };
  return { progress: 1 - easeInOut((t - DOWN - HOLD) / UP), done: false };
}

/**
 * A round dot as a picture, redrawn only when its colour changes. Stamping it a thousand
 * times a frame is several times faster than filling as many arcs.
 */
export function dotSprite(radius: number): (color: string) => HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  const size = Math.max(4, Math.ceil(radius * 2.4));
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  let drawn = "";
  return (color) => {
    if (ctx && color !== drawn) {
      drawn = color;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - 0.5, 0, 7);
      ctx.fill();
    }
    return sprite;
  };
}
