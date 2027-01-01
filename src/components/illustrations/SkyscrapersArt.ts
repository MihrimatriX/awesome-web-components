import { clamp, TAU } from "../core/utils";

export type Rgb = readonly [number, number, number];

export interface CityTone {
  /** Mist between the towers, the `background` prop. */
  fog: Rgb;
  /** Colour that shadows lean to. */
  ink: Rgb;
}

const WHITE: Rgb = [255, 255, 255];
const NIGHT: Rgb = [24, 18, 62];

export const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

export const rgba = ([red, green, blue]: Rgb, alpha = 1): string =>
  `rgba(${Math.round(red)},${Math.round(green)},${Math.round(blue)},${alpha})`;

export function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return { canvas, ctx: canvas.getContext("2d") };
}

/** Any CSS colour as numbers; one that cannot be read (still being typed) becomes `fallback`. */
export function readColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1, 1);
  if (!ctx) return WHITE;
  ctx.fillStyle = CSS.supports("color", color) ? color : fallback;
  ctx.fillRect(0, 0, 1, 1);
  const [red, green, blue] = ctx.getImageData(0, 0, 1, 1).data;
  return [red!, green!, blue!];
}

export const cityTone = (fog: Rgb): CityTone => ({ fog, ink: mix(fog, NIGHT, 0.55) });

export const FACADES = 5;
export type Side = "left" | "right";

/**
 * One wall, seen straight on and hung from its top edge. The scene shears it into place and
 * shows as much of it as the tower is high.
 */
export function drawFacade(
  color: Rgb,
  tone: CityTone,
  side: Side,
  pattern: number,
  width: number,
  height: number,
  dpr: number,
): HTMLCanvasElement {
  const { canvas, ctx } = surface(width * dpr, height * dpr);
  if (!ctx) return canvas;
  ctx.scale(canvas.width / width, canvas.height / height);

  const wall = mix(color, tone.ink, side === "left" ? 0.1 : 0.4);
  const dark = rgba(mix(wall, tone.ink, side === "left" ? 0.3 : 0.36));
  const light = rgba(mix(wall, WHITE, side === "left" ? 0.5 : 0.2));
  const lamp = rgba(mix(wall, [255, 240, 196], side === "left" ? 0.85 : 0.72));
  ctx.fillStyle = rgba(wall);
  ctx.fillRect(0, 0, width, height);

  const edge = width * 0.07;
  const inner = width - edge * 2;
  const top = width * 0.16;

  if (pattern === 0) {
    // Slim pillars from top to bottom.
    const pillars = 7;
    const step = inner / pillars;
    for (let i = 0; i < pillars; i += 1) {
      const x = edge + step * (i + 0.24);
      ctx.fillStyle = dark;
      ctx.fillRect(x, top, step * 0.52, height);
      ctx.fillStyle = light;
      ctx.fillRect(x + step * 0.52, top, step * 0.14, height);
    }
  } else if (pattern === 1) {
    // Window bands, one per floor.
    const floor = width * 0.19;
    for (let y = top, i = 0; y < height; y += floor, i += 1) {
      ctx.fillStyle = dark;
      ctx.fillRect(edge, y, inner, floor * 0.52);
      ctx.fillStyle = light;
      ctx.fillRect(edge, y + floor * 0.52, inner, floor * 0.1);
      if (i % 3 === 1) {
        ctx.fillStyle = lamp;
        ctx.fillRect(edge + inner * ((i * 0.37) % 0.7), y, inner * 0.3, floor * 0.52);
      }
    }
  } else if (pattern === 2) {
    // Separate windows, a few with the lights on.
    const columns = 4;
    const step = inner / columns;
    const floor = step * 1.25;
    for (let y = top, row = 0; y < height; y += floor, row += 1) {
      for (let i = 0; i < columns; i += 1) {
        ctx.fillStyle = (row * 7 + i * 5 + row * i) % 11 < 2 ? lamp : dark;
        ctx.fillRect(edge + step * (i + 0.2), y, step * 0.6, floor * 0.6);
      }
    }
  } else if (pattern === 3) {
    // Brick-like, shifted panes.
    const step = inner / 3;
    const floor = width * 0.15;
    ctx.fillStyle = dark;
    for (let y = top, row = 0; y < height; y += floor, row += 1) {
      const shift = row % 2 === 0 ? 0 : step / 2;
      for (let x = -shift; x < inner; x += step) {
        const from = Math.max(0, x + step * 0.1);
        const to = Math.min(inner, x + step * 0.9);
        if (to > from) ctx.fillRect(edge + from, y, to - from, floor * 0.56);
      }
    }
  } else {
    // Two broad glass shafts with fine floors.
    const shaft = inner * 0.44;
    for (const x of [edge, edge + inner - shaft]) {
      ctx.fillStyle = dark;
      ctx.fillRect(x, top, shaft, height);
      ctx.fillStyle = rgba(wall, 0.75);
      for (let y = top; y < height; y += width * 0.105) ctx.fillRect(x, y, shaft, width * 0.03);
    }
  }

  // The edge under the roof catches the light.
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, Math.max(1, width * 0.035));
  return canvas;
}

/** Mist that is thick at street level and gone at the top; drawn standing on the street. */
export function drawMist(tone: CityTone, height: number): HTMLCanvasElement {
  const { canvas, ctx } = surface(2, height);
  if (!ctx) return canvas;
  const fade = ctx.createLinearGradient(0, 0, 0, canvas.height);
  for (let i = 0; i <= 8; i += 1) fade.addColorStop(i / 8, rgba(tone.fog, (i / 8) ** 1.5));
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 2, canvas.height);
  return canvas;
}

export const ROOFS = 7;

/** One roof from straight above, a square picture that the scene lays flat on its towers. */
export function drawRoof(
  color: Rgb,
  tone: CityTone,
  kind: number,
  pixels: number,
): HTMLCanvasElement {
  const { canvas, ctx } = surface(pixels, pixels);
  if (!ctx) return canvas;
  ctx.scale(canvas.width, canvas.height);
  ctx.fillStyle = rgba(mix(color, WHITE, 0.5));
  ctx.fillRect(0, 0, 1, 1);
  const plate = (fill: string, inset: number) => {
    ctx.fillStyle = fill;
    ctx.fillRect(inset, inset, 1 - inset * 2, 1 - inset * 2);
  };
  // A parapet: the floor of the roof lies a little lower than its rim.
  plate(rgba(mix(color, tone.ink, 0.2)), 0.1);
  plate(rgba(mix(color, WHITE, 0.14)), 0.135);

  if (kind === 1) {
    plate("#79b98a", 0.22);
    ctx.fillStyle = "#4f9773";
    for (const [dx, dy, r] of [
      [0.32, 0.34, 0.1],
      [0.64, 0.3, 0.08],
      [0.66, 0.66, 0.12],
      [0.34, 0.68, 0.08],
    ] as const) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, TAU);
      ctx.fill();
    }
  } else if (kind === 2) {
    ctx.strokeStyle = rgba(mix(color, WHITE, 0.85));
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    ctx.arc(0.5, 0.5, 0.25, 0, TAU);
    ctx.moveTo(0.41, 0.38);
    ctx.lineTo(0.41, 0.62);
    ctx.moveTo(0.41, 0.5);
    ctx.lineTo(0.59, 0.5);
    ctx.moveTo(0.59, 0.38);
    ctx.lineTo(0.59, 0.62);
    ctx.stroke();
  } else if (kind === 3) {
    ctx.fillStyle = rgba(mix(color, WHITE, 0.8));
    ctx.fillRect(0.24, 0.24, 0.52, 0.52);
    ctx.fillStyle = "#63c7de";
    ctx.fillRect(0.29, 0.29, 0.42, 0.42);
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fillRect(0.35, 0.4, 0.2, 0.035);
    ctx.fillRect(0.43, 0.55, 0.2, 0.035);
  }
  return canvas;
}

/** How much of the mist covers something at height `z`, where `thick` is the top of the mist. */
export const mistAt = (z: number, thick: number): number => clamp(1 - z / thick, 0, 1) ** 1.9;
