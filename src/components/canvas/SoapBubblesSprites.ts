import { clamp, TAU } from "../core/utils";

export type Rgb = readonly [number, number, number];

export const SPRITE = 288;
/** Radius of the bubble inside its sprite; the rest is room for the soft edge. */
export const SPRITE_RADIUS = SPRITE / 2 - 4;

export function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: width === 1 });
  return { canvas, ctx: ctx as CanvasRenderingContext2D };
}

/** Any CSS colour as RGB, painted and read back; an invalid one gives the fallback. */
export function parseColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1, 1);
  ctx.fillStyle = fallback;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export const rgba = ([r, g, b]: Rgb, alpha: number) => `rgba(${r},${g},${b},${alpha})`;

export const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  Math.round(from[0] + (to[0] - from[0]) * amount),
  Math.round(from[1] + (to[1] - from[1]) * amount),
  Math.round(from[2] + (to[2] - from[2]) * amount),
];

/** Nanometres, one per colour channel. */
const WAVELENGTHS = [640, 535, 455] as const;
const WATER = 1.33;

/**
 * The soap film itself. Light reflected by the front and the back of the film interferes,
 * so the colour follows from the film's thickness and the viewing angle; the thickness is
 * a swirling field that is thinner at the top, as gravity drains it.
 */
export function filmSprite(seed: number, colored: boolean): HTMLCanvasElement {
  const { canvas, ctx } = surface(SPRITE, SPRITE);
  const image = ctx.createImageData(SPRITE, SPRITE);
  const data = image.data;
  const centre = SPRITE / 2;

  for (let py = 0; py < SPRITE; py += 1) {
    for (let px = 0; px < SPRITE; px += 1) {
      const x = (px + 0.5 - centre) / SPRITE_RADIUS;
      const y = (py + 0.5 - centre) / SPRITE_RADIUS;
      const r2 = x * x + y * y;
      if (r2 > 1.03) continue;
      const radius = Math.sqrt(r2);
      const facing = Math.sqrt(Math.max(0, 1 - r2));

      const wx = x + 0.34 * Math.sin(y * 3.1 + seed) + 0.13 * Math.sin(y * 7.3 + x * 2 + seed * 2);
      const wy = y + 0.3 * Math.sin(x * 2.7 + seed * 1.7) + 0.11 * Math.sin(x * 6.1 - y * 3 + seed);
      const swirl = Math.sin(wx * 3.4 + seed * 3) * 0.6 + Math.sin(wy * 5.2 - wx * 2.2) * 0.4;
      const thickness = 330 + wy * 150 + swirl * 95;
      const path = 2 * WATER * thickness * Math.sqrt(1 - Math.min(1, r2) / (WATER * WATER));

      const edge = (1 - facing) ** 1.7;
      const rim = Math.exp(-(((radius - 0.978) / 0.013) ** 2));
      const veil = 0.05 + edge * 0.82 + rim * 0.42;
      const inside = clamp((1 - radius) * SPRITE_RADIUS + 0.5, 0, 1);

      const offset = (py * SPRITE + px) * 4;
      let light = 0;
      for (let channel = 0; channel < 3; channel += 1) {
        const phase = (Math.PI * path) / WAVELENGTHS[channel]!;
        const wave = colored ? Math.sin(phase) ** 2 : 0.92;
        // Lifted towards white at the rim: a film seen edge-on reflects everything.
        const value = clamp(0.16 + wave * 0.95 + rim * 0.5, 0, 1);
        data[offset + channel] = value * 255;
        light += value / 3;
      }
      data[offset + 3] = clamp(veil * (0.45 + light * 0.65), 0, 0.96) * inside * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function arcPatch(
  ctx: CanvasRenderingContext2D,
  from: number,
  to: number,
  inner: number,
  outer: number,
) {
  ctx.beginPath();
  ctx.arc(0, 0, outer, from, to);
  ctx.arc(0, 0, inner, to, from, true);
  ctx.closePath();
}

/** Reflections of a window: upright on the front of the bubble, upside down on its back. */
export function shineSprite(): HTMLCanvasElement {
  const { canvas, ctx } = surface(SPRITE, SPRITE);
  const r = SPRITE_RADIUS;
  ctx.translate(SPRITE / 2, SPRITE / 2);

  const sky = ctx.createRadialGradient(-r * 0.4, -r * 0.52, 0, -r * 0.4, -r * 0.52, r * 0.62);
  sky.addColorStop(0, "rgba(255,255,255,.34)");
  sky.addColorStop(1, "rgba(255,255,255,0)");
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.clip();
  ctx.fillStyle = sky;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();

  // Drawn far outside and brought back by its shadow, which gives a soft edge everywhere.
  ctx.shadowOffsetX = SPRITE * 3;
  ctx.fillStyle = "#fff";
  const soft = (blur: number, alpha: number, draw: () => void) => {
    ctx.save();
    ctx.shadowBlur = blur;
    ctx.shadowColor = `rgba(255,255,255,${alpha})`;
    ctx.translate(-SPRITE * 3, 0);
    draw();
    ctx.restore();
  };
  const panes = (centre: number, spread: number, inner: number, outer: number) => {
    const middle = (inner + outer) / 2;
    for (const side of [-1, 1]) {
      const near = centre + side * 0.02;
      const far = centre + side * spread;
      const from = Math.min(near, far);
      const to = Math.max(near, far);
      arcPatch(ctx, from, to, r * inner, r * (middle - 0.008));
      ctx.fill();
      arcPatch(ctx, from, to, r * (middle + 0.008), r * outer);
      ctx.fill();
    }
  };
  const topLeft = -Math.PI * 0.72;
  soft(9, 0.5, () => panes(topLeft, 0.36, 0.6, 0.88));
  soft(2.5, 0.86, () => panes(topLeft, 0.33, 0.63, 0.86));
  soft(4, 0.42, () => panes(topLeft + Math.PI, 0.24, 0.66, 0.82));
  soft(7, 0.5, () => {
    arcPatch(ctx, Math.PI * 0.08, Math.PI * 0.62, r * 0.93, r * 0.965);
    ctx.fill();
  });
  soft(3, 0.95, () => {
    ctx.beginPath();
    ctx.arc(r * 0.34, -r * 0.66, r * 0.035, 0, TAU);
    ctx.fill();
  });
  return canvas;
}

/** Shrinking and growing again in steps is a cheap blur that works in every browser. */
export function outOfFocus(layers: readonly HTMLCanvasElement[]): HTMLCanvasElement {
  let blurred = surface(40, 40);
  blurred.ctx.imageSmoothingQuality = "high";
  for (const layer of layers) blurred.ctx.drawImage(layer, 4, 4, 32, 32);
  for (const size of [80, 160]) {
    const next = surface(size, size);
    next.ctx.imageSmoothingQuality = "high";
    // Two half-strength copies, slightly apart, melt the steps of the small one.
    next.ctx.drawImage(blurred.canvas, 0, 0, size, size);
    next.ctx.globalAlpha = 0.5;
    next.ctx.drawImage(blurred.canvas, -1, -1, size + 2, size + 2);
    blurred = next;
  }
  return blurred.canvas;
}

/** Half and quarter size copies: shrinking the full sprite in one go leaves the thin rim jagged. */
export function withSmaller(full: HTMLCanvasElement): readonly HTMLCanvasElement[] {
  const levels = [full];
  for (let i = 0; i < 2; i += 1) {
    const from = levels[i]!;
    const next = surface(from.width / 2, from.height / 2);
    next.ctx.imageSmoothingQuality = "high";
    next.ctx.drawImage(from, 0, 0, next.canvas.width, next.canvas.height);
    levels.push(next.canvas);
  }
  return levels;
}

export function pickLevel(levels: readonly HTMLCanvasElement[], devicePixels: number) {
  const level = devicePixels > SPRITE * 0.5 ? 0 : devicePixels > SPRITE * 0.27 ? 1 : 2;
  return levels[level]!;
}

export function dropletSprite(tint: Rgb): HTMLCanvasElement {
  const { canvas, ctx } = surface(32, 32);
  const body = ctx.createRadialGradient(12, 11, 1, 16, 16, 14);
  body.addColorStop(0, "#fff");
  body.addColorStop(0.35, rgba(mix(tint, [255, 255, 255], 0.6), 0.95));
  body.addColorStop(0.8, rgba(tint, 0.75));
  body.addColorStop(1, rgba(tint, 0));
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, 32, 32);
  return canvas;
}

/** A bright, hazy room in the chosen colour, with a few lights far out of focus. */
export function backdropSprite(width: number, height: number, color: Rgb): HTMLCanvasElement {
  const ratio = Math.min(1, 720 / Math.max(width, height));
  const w = width * ratio;
  const h = height * ratio;
  const { canvas, ctx } = surface(w, h);
  const white: Rgb = [255, 255, 255];
  const deep: Rgb = [14, 74, 92];

  const base = ctx.createLinearGradient(0, 0, w * 0.25, h);
  base.addColorStop(0, rgba(mix(color, white, 0.42), 1));
  base.addColorStop(0.45, rgba(color, 1));
  base.addColorStop(1, rgba(mix(color, deep, 0.5), 1));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const reach = Math.hypot(w, h);
  const light = (x: number, y: number, radius: number, tint: Rgb, alpha: number) => {
    const glow = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * reach);
    glow.addColorStop(0, rgba(tint, alpha));
    glow.addColorStop(0.5, rgba(tint, alpha * 0.35));
    glow.addColorStop(1, rgba(tint, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  };
  light(0.12, -0.05, 0.62, [255, 246, 226], 0.75);
  light(0.97, 0.1, 0.5, [214, 205, 255], 0.55);
  light(0.5, 1.1, 0.5, [84, 132, 205], 0.3);

  const discs = [
    [0.1, 0.78, 0.07, 0.1],
    [0.24, 0.36, 0.045, 0.12],
    [0.47, 0.17, 0.06, 0.11],
    [0.68, 0.7, 0.085, 0.07],
    [0.83, 0.42, 0.05, 0.12],
    [0.93, 0.86, 0.06, 0.08],
    [0.38, 0.88, 0.04, 0.09],
  ] as const;
  for (const [x, y, size, alpha] of discs) {
    const radius = size * Math.sqrt(w * h);
    const disc = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius);
    disc.addColorStop(0, `rgba(255,255,255,${alpha * 0.7})`);
    disc.addColorStop(0.82, `rgba(255,255,255,${alpha})`);
    disc.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = disc;
    ctx.fillRect(x * w - radius, y * h - radius, radius * 2, radius * 2);
  }
  return canvas;
}
