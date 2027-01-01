import { seededRandom } from "../core/utils";

/** How many steps lie between "all there" and "all dust". */
export const GRAIN_LEVELS = 5;

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function surface(
  width: number,
  height: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return [canvas, canvas.getContext("2d") as CanvasRenderingContext2D];
}

/** Reads any CSS colour. */
export function readColor(color: string, fallback: Rgb): Rgb {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return fallback;
  ctx.fillStyle = `rgb(${fallback.r} ${fallback.g} ${fallback.b})`;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return { r, g, b };
}

/** Towards white (positive) or a warm black (negative). */
export function shade({ r, g, b }: Rgb, amount: number, alpha = 1): string {
  const [tr, tg, tb] = amount > 0 ? [255, 252, 236] : [46, 16, 0];
  const at = Math.abs(amount);
  const mix = (from: number, to: number) => Math.round(from + (to - from) * at);
  return `rgba(${mix(r, tr)}, ${mix(g, tg)}, ${mix(b, tb)}, ${alpha})`;
}

/** Noise with one sharp threshold per level; letters are cut with it to look like dust. */
export function grainTiles(): HTMLCanvasElement[] {
  const tile = 192;
  const noise = new Float32Array(tile * tile);
  for (let i = 0; i < noise.length; i += 1) noise[i] = Math.random();
  return Array.from({ length: GRAIN_LEVELS - 1 }, (_, level) => {
    const [canvas, ctx] = surface(tile, tile);
    const image = ctx.createImageData(tile, tile);
    const limit = ((level + 1) / GRAIN_LEVELS) ** 1.35;
    for (let i = 0; i < noise.length; i += 1) {
      image.data[i * 4 + 3] = (noise[i] as number) < limit ? 255 : 0;
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  });
}

/** A four-pointed glint with a soft heart. */
export function glintSprite(gold: Rgb): HTMLCanvasElement {
  const side = 128;
  const [canvas, ctx] = surface(side, side);
  const half = side / 2;
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(half, half);
  const heart = ctx.createRadialGradient(0, 0, 0, 0, 0, half * 0.5);
  heart.addColorStop(0, shade(gold, 0.95, 0.9));
  heart.addColorStop(0.25, shade(gold, 0.4, 0.4));
  heart.addColorStop(1, shade(gold, 0, 0));
  ctx.fillStyle = heart;
  ctx.fillRect(-half, -half, side, side);
  for (const [long, turn] of [
    [1, 0],
    [1, 1],
  ] as const) {
    ctx.save();
    ctx.rotate((turn * Math.PI) / 2);
    const ray = ctx.createLinearGradient(-half * long, 0, half * long, 0);
    ray.addColorStop(0, shade(gold, 0.3, 0));
    ray.addColorStop(0.5, shade(gold, 1, 1));
    ray.addColorStop(1, shade(gold, 0.3, 0));
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(-half * long, 0);
    ctx.quadraticCurveTo(0, 0, 0, -half * 0.09);
    ctx.quadraticCurveTo(0, 0, half * long, 0);
    ctx.quadraticCurveTo(0, 0, 0, half * 0.09);
    ctx.quadraticCurveTo(0, 0, -half * long, 0);
    ctx.fill();
    ctx.restore();
  }
  return canvas;
}

/** The wide warm light around the moving spark. */
export function haloSprite(gold: Rgb): HTMLCanvasElement {
  const side = 128;
  const [canvas, ctx] = surface(side, side);
  const light = ctx.createRadialGradient(side / 2, side / 2, 0, side / 2, side / 2, side / 2);
  light.addColorStop(0, shade(gold, 0.9, 1));
  light.addColorStop(0.06, shade(gold, 0.7, 0.85));
  light.addColorStop(0.2, shade(gold, 0.1, 0.34));
  light.addColorStop(0.5, shade(gold, -0.2, 0.1));
  light.addColorStop(1, shade(gold, -0.3, 0));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, side, side);
  return canvas;
}

/** A glowing night sky with out-of-focus lights, painted once. */
export function paintBackdrop(
  back: CanvasRenderingContext2D,
  night: Rgb,
  gold: Rgb,
  { width, height, scale }: { width: number; height: number; scale: number },
): void {
  const light = back.createRadialGradient(
    width / 2,
    height * 0.5,
    0,
    width / 2,
    height * 0.5,
    Math.hypot(width, height) * 0.56,
  );
  const mix = (at: number, toGold: number) => {
    const tone = (from: number, metal: number) => Math.round((from + (metal - from) * toGold) * at);
    return `rgb(${tone(night.r, gold.r)} ${tone(night.g, gold.g)} ${tone(night.b, gold.b)})`;
  };
  light.addColorStop(0, mix(1.25, 0.16));
  light.addColorStop(0.45, mix(1, 0.03));
  light.addColorStop(1, mix(0.32, 0));
  back.globalCompositeOperation = "source-over";
  back.fillStyle = light;
  back.fillRect(0, 0, width, height);
  // Out-of-focus lights, far behind the letters.
  back.globalCompositeOperation = "lighter";
  const random = seededRandom(12);
  for (let i = 0; i < 22; i += 1) {
    const size = scale * (16 + random() * 62);
    const x = random() * width;
    // Kept to the upper and lower thirds, where they do not muddy the letters.
    const y = (random() < 0.5 ? random() * 0.34 : 1 - random() * 0.34) * height;
    const disc = back.createRadialGradient(x, y, 0, x, y, size);
    disc.addColorStop(0, shade(gold, -0.1, 0.5));
    disc.addColorStop(0.86, shade(gold, 0.05, 0.8));
    disc.addColorStop(1, shade(gold, 0, 0));
    back.globalAlpha = 0.03 + random() * 0.075;
    back.fillStyle = disc;
    back.fillRect(x - size, y - size, size * 2, size * 2);
  }
  back.globalAlpha = 1;
}
