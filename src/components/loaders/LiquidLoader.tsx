"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { clamp, TAU, toInt, toNumber } from "../core/utils";

export interface LiquidLoaderProps extends CanvasEffectProps {
  /** Colours of the liquid from left to right, two or more. @default ["#7a3cff", "#ff3d8b", "#ff9d2e"] */
  colors?: readonly string[];
  /** Number of drops; half of them start on each side (2–10). @default 6 */
  drops?: number;
  /** How far apart two drops still hold on to each other (0–1). @default 0.7 */
  stickiness?: number;
  /** Plain colour of the backdrop. @default "#ffeee6" */
  background?: string;
}

interface LiquidOptions {
  colors: readonly string[];
  drops: number;
  stickiness: number;
  background: string;
}

interface Drop {
  x: number;
  r: number;
}

/** Points of the surface from left to right: x and the half height there. */
interface Surface {
  xs: number[];
  hs: number[];
}

const DEFAULT_COLORS = ["#7a3cff", "#ff3d8b", "#ff9d2e"] as const;
const CYCLE_STEPS = 60 * 4.8;
/** Radians between two drops of one stream. */
const STAGGER = 0.85;
const SHADES = 9;
const SWATCHES = 48;

/**
 * All drops sit on one line, so the liquid is a body of revolution: for every x there is one
 * half height where the field of the drops drops to 1. Solving that gives a smooth outline at
 * any size, which a blur filter would not.
 */
function field(drops: readonly Drop[], x: number, ySquared: number, power: number): number {
  let sum = 0;
  for (const drop of drops) {
    const dx = x - drop.x;
    sum += ((drop.r * drop.r) / (dx * dx + ySquared + 1e-6)) ** power;
  }
  return sum;
}

function halfHeight(drops: readonly Drop[], x: number, power: number): number {
  // Inside a drop its own surface is a lower bound; from there Newton only moves outwards.
  let y2 = 0;
  for (const drop of drops) y2 = Math.max(y2, drop.r * drop.r - (x - drop.x) ** 2);
  for (let i = 0; i < 6; i += 1) {
    let sum = -1;
    let slope = 0;
    for (const drop of drops) {
      const dx = x - drop.x;
      const d2 = dx * dx + y2 + 1e-6;
      const part = ((drop.r * drop.r) / d2) ** power;
      sum += part;
      slope -= (power * part) / d2;
    }
    if (sum < 1e-4) break;
    y2 -= sum / slope;
  }
  return Math.sqrt(Math.max(0, y2));
}

/** One entry per separate piece of liquid. */
function findSurfaces(drops: readonly Drop[], unit: number, power: number): Surface[] {
  const centres = drops.map((drop) => drop.x);
  const start = Math.min(...centres) - unit * 3;
  const end = Math.max(...centres) + unit * 3;
  const stride = unit * 0.07;
  const surfaces: Surface[] = [];

  const edge = (inside: number, outside: number) => {
    let a = inside;
    let b = outside;
    for (let i = 0; i < 12; i += 1) {
      const middle = (a + b) / 2;
      if (field(drops, middle, 0, power) > 1) a = middle;
      else b = middle;
    }
    return a;
  };

  let from: number | null = null;
  for (let x = start; x <= end; x += stride) {
    const wet = field(drops, x, 0, power) > 1;
    if (wet && from === null) from = edge(x, x - stride);
    else if (!wet && from !== null) {
      const to = edge(x - stride, x);
      const count = Math.round(clamp(((to - from) / unit) * 16, 22, 130));
      const surface: Surface = { xs: [], hs: [] };
      for (let i = 0; i <= count; i += 1) {
        // Cosine spacing: the outline is vertical at both ends and needs more points there.
        const px = from + ((to - from) * (1 - Math.cos((Math.PI * i) / count))) / 2;
        surface.xs.push(px);
        surface.hs.push(i === 0 || i === count ? 0 : halfHeight(drops, px, power));
      }
      surfaces.push(surface);
      from = null;
    }
  }
  return surfaces;
}

/** Fills the band between two heights, given as functions of the half height and the index. */
function fillBand(
  ctx: CanvasRenderingContext2D,
  { xs, hs }: Surface,
  upper: (h: number, index: number) => number,
  lower: (h: number, index: number) => number,
): void {
  ctx.beginPath();
  for (let i = 0; i < xs.length; i += 1) ctx.lineTo(xs[i]!, upper(hs[i]!, i));
  for (let i = xs.length - 1; i >= 0; i -= 1) ctx.lineTo(xs[i]!, lower(hs[i]!, i));
  ctx.closePath();
  ctx.fill();
}

/** 1 where the surface leans towards the light, falling to 0 within `width` of that slope. */
function facing({ xs, hs }: Surface, slope: number, width: number): number[] {
  return xs.map((_, i) => {
    if (i === 0 || i === xs.length - 1) return 0;
    const lean = (hs[i + 1]! - hs[i - 1]!) / Math.max(1e-6, xs[i + 1]! - xs[i - 1]!);
    return Math.max(0, 1 - ((lean - slope) / width) ** 2);
  });
}

const setupLiquid: CanvasSetup<LiquidOptions> = ({
  ctx,
  width: w,
  height: h,
  options,
  loop,
  still,
}) => {
  const cx = w / 2;
  const cy = h * 0.455;
  const roomy = h * 0.125;
  const reach = clamp(((w * 0.88) / roomy - 3.2) / 2, 3.3, 6.4);
  const unit = Math.min(roomy, (w * 0.88) / (reach * 2 + 3.2));
  const travel = reach * unit;
  const left = cx - travel - unit * 1.5;
  const span = (travel + unit * 1.5) * 2;
  const floorY = cy + unit * 2.75;

  let time = 0;
  let painted = "";
  let brightness = 1;
  let liquid: CanvasGradient | string = "";
  let shadows: HTMLCanvasElement | null = null;

  /** Everything that only changes with the colours. */
  const prepare = (colors: readonly string[], background: string) => {
    const key = [...colors, background].join("|");
    if (key === painted) return;
    painted = key;
    const across = ctx.createLinearGradient(left, 0, left + span, 0);
    const sheet = document.createElement("canvas");
    sheet.width = SWATCHES;
    sheet.height = 1;
    const sheetCtx = sheet.getContext("2d")!;
    const swatch = sheetCtx.createLinearGradient(0, 0, SWATCHES, 0);
    colors.forEach((color, index) => {
      // Flat ends: the big drops that rest there then show one rich colour each.
      const stop = 0.1 + (0.8 * index) / Math.max(1, colors.length - 1);
      across.addColorStop(stop, color);
      swatch.addColorStop(stop, color);
    });
    liquid = across;

    // A dark backdrop gets a faint light; the full one would turn it grey.
    sheetCtx.fillStyle = background;
    sheetCtx.fillRect(0, 0, 1, 1);
    const [red = 0, green = 0, blue = 0] = sheetCtx.getImageData(0, 0, 1, 1).data;
    brightness = (0.3 * red + 0.59 * green + 0.11 * blue) / 255;
    sheetCtx.clearRect(0, 0, 1, 1);
    sheetCtx.fillStyle = swatch;
    sheetCtx.fillRect(0, 0, SWATCHES, 1);

    // One soft round shadow per swatch, side by side: coloured, without a blur filter.
    shadows = document.createElement("canvas");
    shadows.width = SWATCHES * 64;
    shadows.height = 64;
    const soft = shadows.getContext("2d")!;
    const fade = soft.createRadialGradient(32, 32, 0, 32, 32, 31);
    for (let i = 0; i <= 8; i += 1) {
      fade.addColorStop(i / 8, `rgba(0,0,0,${((1 + Math.cos((Math.PI * i) / 8)) / 2) ** 1.3})`);
    }
    for (let i = 0; i < SWATCHES; i += 1) {
      soft.setTransform(1, 0, 0, 1, i * 64, 0);
      soft.fillStyle = fade;
      soft.fillRect(0, 0, 64, 64);
    }
    soft.setTransform(1, 0, 0, 1, 0, 0);
    soft.globalCompositeOperation = "source-in";
    soft.imageSmoothingEnabled = false;
    soft.drawImage(sheet, 0, 0, SWATCHES * 64, 64);
  };

  const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.62);
  light.addColorStop(0, "rgba(255,255,255,0.85)");
  light.addColorStop(1, "rgba(255,255,255,0)");
  const tone = ctx.createLinearGradient(0, 0, 0, h);
  tone.addColorStop(0, "rgba(255,255,255,0.25)");
  tone.addColorStop(1, "rgba(120,30,60,0.07)");

  const step = () => {
    time += TAU / CYCLE_STEPS;
  };

  const render = () => {
    const { colors, drops: count, stickiness, background } = options();
    prepare(colors, background);

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = light;
    ctx.globalAlpha = Math.max(0.08, brightness ** 2);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    // Two streams start on opposite ends, cross in the middle and gather on the other side.
    // The sine of the cosine rests longer at the ends, so the drops pile up there.
    const shrink = Math.min(1, Math.sqrt(7 / (count + 1)));
    const drops: Drop[] = Array.from({ length: count }, (_, index) => {
      const rank = Math.floor(index / 2);
      const angle = time - rank * STAGGER + (index % 2) * Math.PI;
      return {
        x: cx - travel * Math.sin((Math.PI / 2) * Math.cos(angle)),
        r: unit * shrink * Math.max(0.5, 1.08 - 0.17 * rank),
      };
    });

    if (shadows) {
      for (const { x, r } of drops) {
        const swatch = Math.round(clamp((x - left) / span, 0, 1) * (SWATCHES - 1));
        ctx.globalAlpha = 0.34;
        ctx.drawImage(
          shadows,
          swatch * 64,
          0,
          64,
          64,
          x - r * 2,
          floorY - r * 0.42,
          r * 4,
          r * 0.84,
        );
      }
      ctx.globalAlpha = 1;
    }

    const surfaces = findSurfaces(drops, unit, 2.5 - 1.5 * stickiness);
    for (const surface of surfaces) {
      ctx.fillStyle = liquid;
      fillBand(
        ctx,
        surface,
        (y) => cy - y,
        (y) => cy + y,
      );

      // Shade in bands that follow the outline, so a neck is as round as a drop. They crowd
      // towards the rim, which leaves no crease along the middle.
      ctx.fillStyle = "rgba(70,0,70,0.04)";
      for (let i = 1; i <= SHADES; i += 1) {
        const share = Math.sqrt(i / (SHADES + 1));
        fillBand(
          ctx,
          surface,
          (y) => cy + y * share,
          (y) => cy + y,
        );
      }
      ctx.fillStyle = "rgba(255,255,255,0.045)";
      for (let i = 1; i <= SHADES; i += 1) {
        const share = Math.sqrt(i / (SHADES + 1));
        fillBand(
          ctx,
          surface,
          (y) => cy - y,
          (y) => cy - y * share,
        );
      }

      // Light from the floor along the belly, then the window light on top.
      const belly = facing(surface, -0.1, 0.95);
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      fillBand(
        ctx,
        surface,
        (y, i) => cy + y * (0.86 - 0.05 * belly[i]!),
        (y, i) => cy + y * (0.86 + 0.04 * belly[i]!),
      );
      const shine = facing(surface, 0.22, 0.48).map(
        // No window fits on a thin neck.
        (value, i) => value * clamp((surface.hs[i]! / unit - 0.3) * 3, 0, 1),
      );
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      fillBand(
        ctx,
        surface,
        (y, i) => cy - y * (0.64 + 0.17 * shine[i]!),
        (y, i) => cy - y * (0.64 - 0.17 * shine[i]!),
      );
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      fillBand(
        ctx,
        surface,
        (y, i) => cy - y * (0.66 + 0.09 * shine[i]! ** 2),
        (y, i) => cy - y * (0.66 - 0.09 * shine[i]! ** 2),
      );
    }
  };

  // The still picture shows the streams joined in the middle; in motion they are about to meet.
  const middleRank = (Math.ceil(options().drops / 2) - 1) / 2;
  time = still ? Math.PI / 2 + STAGGER * middleRank - 0.15 : 2.85;
  return loop(step, { render, warmup: 1 });
};

/** Glossy drops that stream through each other in a row, pulling liquid bridges between them. */
export function LiquidLoader({
  colors = DEFAULT_COLORS,
  drops = 6,
  stickiness = 0.7,
  background = "#ffeee6",
  ...rest
}: LiquidLoaderProps) {
  return (
    <CanvasHost
      {...rest}
      setup={setupLiquid}
      options={{
        colors: colors.length > 0 ? colors : DEFAULT_COLORS,
        drops: toInt(drops, 6, 2, 10),
        stickiness: toNumber(stickiness, 0.7, 0, 1),
        background,
      }}
      defaultHeight={320}
      label="Loading"
    />
  );
}
