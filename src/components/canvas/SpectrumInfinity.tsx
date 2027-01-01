"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, type Point, seededRandom, TAU, toInt, toNumber } from "../core/utils";

export interface SpectrumInfinityProps extends CanvasEffectProps, InteractiveProps {
  /** Bars along the whole figure; small boxes draw fewer (60–320). @default 200 */
  bars?: number;
  /** How high the bars leap (0.3–1.5). @default 1 */
  leap?: number;
  /** Waves of energy running along the sign (1–3). @default 1 */
  pulses?: number;
  /** Colours from the front of a wave to its tail (2 to 8). @default ["#d6ff3f", "#2bf5a0", "#19c8ff", "#6a6bff", "#e83dff", "#ff3d7f", "#ff9a3d"] */
  colors?: readonly string[];
  /** Backdrop colour. The bars glow on a dark one and turn into ink on a light one. @default "#16041f" */
  background?: string;
}

interface SpectrumOptions {
  bars: number;
  leap: number;
  pulses: number;
  colors: readonly string[];
  background: string;
  interactive: boolean;
}

const DEFAULT_COLORS = [
  "#d6ff3f",
  "#2bf5a0",
  "#19c8ff",
  "#6a6bff",
  "#e83dff",
  "#ff3d7f",
  "#ff9a3d",
] as const;

const STEPS_PER_LAP = 400;
const SHADES = 128;
/** How far the circles of the sign stand from the middle, and the most a letterbox pulls them out. */
const OFFSET = 1.4;
const WIDEST_OFFSET = 2.1;

/** Steps done so far, kept per canvas so a rebuild (resize, new colour) carries on where it was. */
const clocks = new WeakMap<HTMLCanvasElement, number>();

interface Spot extends Point {
  /** Unit vector pointing out of the lobe. */
  nx: number;
  ny: number;
  /** 0 where the lines cross, 1 on the rounds: bars stay short where they would tangle. */
  room: number;
}

/** The sign: two circles of radius 1, `offset` from the middle, joined by crossing lines. */
function signShape(offset: number) {
  const tangent = Math.sqrt(offset * offset - 1);
  const lean = Math.asin(1 / offset);
  return { offset, tangent, lean, lobe: 2 * tangent + Math.PI + 2 * lean };
}

/** Point `u` (0–1) of the sign: out to the upper right, round, back through the middle, left. */
function spotAt(u: number, { offset, tangent, lean, lobe }: ReturnType<typeof signShape>): Spot {
  const along = (u * 2) % 1;
  const side = u < 0.5 ? 1 : -1;
  const s = along * lobe;
  const cos = Math.cos(lean);
  const sin = Math.sin(lean);
  let x: number;
  let y: number;
  let nx: number;
  let ny: number;
  if (s < tangent) {
    [x, y, nx, ny] = [s * cos, -s * sin, -sin, -cos];
  } else if (s > lobe - tangent) {
    const left = lobe - s;
    [x, y, nx, ny] = [left * cos, left * sin, -sin, cos];
  } else {
    const angle = -Math.PI / 2 - lean + (s - tangent);
    nx = Math.cos(angle);
    ny = Math.sin(angle);
    [x, y] = [offset + nx, ny];
  }
  const away = clamp((Math.hypot(x, y) - 0.12) / 1.05, 0, 1);
  return { x: x * side, y, nx: nx * side, ny, room: away * away * (3 - 2 * away) };
}

/** The colours as `SHADES` steps of one gradient, whatever CSS colour format they use. */
function gradientShades(colors: readonly string[]): readonly string[] {
  const strip = document.createElement("canvas");
  strip.width = SHADES;
  strip.height = 1;
  const ctx = strip.getContext("2d");
  if (!ctx) return Array.from({ length: SHADES }, () => "#fff");
  const gradient = ctx.createLinearGradient(0, 0, SHADES, 0);
  colors.forEach((color, index) => {
    try {
      gradient.addColorStop(index / Math.max(1, colors.length - 1), color);
    } catch {
      // Not a colour; the neighbours close the gap.
    }
  });
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SHADES, 1);
  const { data } = ctx.getImageData(0, 0, SHADES, 1);
  return Array.from(
    { length: SHADES },
    (_, i) => `rgb(${data[i * 4]}, ${data[i * 4 + 1]}, ${data[i * 4 + 2]})`,
  );
}

/** On a light backdrop added light would vanish, so there the bars are printed instead. */
function isLight(color: string): boolean {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return red * 0.3 + green * 0.59 + blue * 0.11 > 140;
}

/** A small canvas whose drawing is blurred simply by being blown up again. */
function smallSurface(width: number, height: number, factor: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width * factor));
  canvas.height = Math.max(1, Math.ceil(height * factor));
  const ctx = canvas.getContext("2d");
  ctx?.scale(canvas.width / width, canvas.height / height);
  return ctx;
}

const setupSpectrum: CanvasSetup<SpectrumOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  options,
  pointer,
}) => {
  const { bars, leap, colors, background } = options();
  const upright = h > w * 1.1;
  const long = upright ? h : w;
  const short = upright ? w : h;
  // Half the sign is 2.4 by 1 rounds; the rest is room for the highest leap.
  const radius = Math.min(long / (4.98 + 1.27 * leap), short / (2.12 + 1.27 * leap));
  // A letterbox leaves room at both ends, so the sign stretches into some of it.
  const spare = long / 2 / radius - (1.35 + 0.64 * leap);
  const shape = signShape(clamp(spare * 0.7, OFFSET, WIDEST_OFFSET));
  const count = Math.min(bars, Math.max(60, Math.round((shape.lobe * 2 * radius) / 4.2)));
  const pitch = (shape.lobe * 2 * radius) / count;
  const thick = clamp(pitch * 0.46, 1, 7);
  const shades = gradientShades(colors);
  const blend: GlobalCompositeOperation = isLight(background) ? "multiply" : "lighter";

  const random = seededRandom(7);
  const field = Array.from({ length: count }, (_, index) => ({
    ...spotAt((index + 0.5) / count, shape),
    u: (index + 0.5) / count,
    // Every bar answers to its own mix of beats, like a band of an equaliser.
    beatA: 0.11 + random() * 0.1,
    beatB: 0.045 + random() * 0.05,
    phaseA: random() * TAU,
    phaseB: random() * TAU,
    level: 0,
    shade: 0,
    cap: 0,
    fall: 0,
  }));

  let tick = clocks.get(canvas) ?? 430;
  let hover: Point | null = null;

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const at = pointer(event);
    const x = (at.x - w / 2) / radius;
    const y = (at.y - h / 2) / radius;
    hover = upright ? { x: y, y: -x } : { x, y };
  };
  const onPointerLeave = () => {
    hover = null;
  };
  const events = new AbortController();
  canvas.addEventListener("pointermove", onPointer, { signal: events.signal });
  canvas.addEventListener("pointerdown", onPointer, { signal: events.signal });
  canvas.addEventListener("pointerleave", onPointerLeave, { signal: events.signal });
  canvas.addEventListener("pointercancel", onPointerLeave, { signal: events.signal });

  const step = () => {
    tick += 1;
    const { pulses, interactive } = options();
    const reach = 1 / pulses;
    const at = interactive ? hover : null;
    const lap = tick / STEPS_PER_LAP;

    for (const bar of field) {
      // 0 right at the front of the wave, growing to 1 where the next one arrives.
      const behind = ((((lap - bar.u) % reach) + reach) % reach) / reach;
      const swell = behind < 0.97 ? (1 - behind / 0.97) ** 1.15 : (behind - 0.97) / 0.03;
      const beat =
        0.5 +
        0.32 * Math.sin(tick * bar.beatA + bar.phaseA) +
        0.28 * Math.sin(tick * bar.beatB + bar.phaseB);
      const front = Math.exp(-((behind / 0.05) ** 2));
      let target = swell * (0.14 + 0.72 * Math.max(0, beat)) + front * 0.34;

      if (at) {
        const distance = Math.hypot(at.x - bar.x, at.y - bar.y);
        target = Math.max(target, Math.exp(-((distance / 0.42) ** 2)) * (0.55 + 0.45 * beat));
      }

      target = Math.min(target, 1.1);
      bar.level += (target - bar.level) * (target > bar.level ? 0.34 : 0.1);
      bar.shade = behind < 0.97 ? behind / 0.97 : 0;

      // The cap is thrown up by its bar, hangs for a moment and drops back on it.
      if (bar.level >= bar.cap) {
        bar.cap = bar.level;
        bar.fall = -0.006;
      } else {
        bar.fall += 0.00042;
        bar.cap = Math.max(bar.level, bar.cap - Math.max(0, bar.fall));
      }
    }
  };

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 3.4);
  glow.addColorStop(0, "rgba(168, 70, 255, .2)");
  glow.addColorStop(0.55, "rgba(140, 40, 220, .08)");
  glow.addColorStop(1, "rgba(120, 20, 200, 0)");

  // The bloom is as soft as `radius`, not as the pixels: about 20 cells across one round.
  const near = smallSurface(w, h, Math.min(0.5, 22 / radius));
  const far = smallSurface(w, h, Math.min(0.25, 9 / radius));

  const drawBars = (
    target: CanvasRenderingContext2D,
    width: number,
    rest: number,
    strength: number,
  ) => {
    target.lineCap = "round";
    target.lineWidth = width;
    for (const bar of field) {
      const room = 0.3 + 0.7 * bar.room;
      const outer = (0.045 + bar.level * 0.56 * leap) * room;
      const inner = (0.045 + bar.level * 0.25 * leap) * room;
      target.strokeStyle = shades[Math.min(SHADES - 1, Math.floor(bar.shade * SHADES))] ?? "#fff";
      target.globalAlpha = rest + clamp(bar.level * 1.5, 0, 1) * strength;
      target.beginPath();
      target.moveTo((bar.x - bar.nx * inner) * radius, (bar.y - bar.ny * inner) * radius);
      target.lineTo((bar.x + bar.nx * outer) * radius, (bar.y + bar.ny * outer) * radius);
      target.stroke();
    }
  };

  const centre = (target: CanvasRenderingContext2D) => {
    target.translate(w / 2, h / 2);
    if (upright) target.rotate(Math.PI / 2);
  };

  const drawCaps = () => {
    for (const bar of field) {
      const room = 0.3 + 0.7 * bar.room;
      const outer = (0.045 + bar.level * 0.56 * leap) * room;
      const cap = (0.045 + bar.cap * 0.56 * leap) * room + thick / radius;
      if (cap < outer + (thick * 1.5) / radius) continue;
      ctx.fillStyle = shades[Math.min(SHADES - 1, Math.floor(bar.shade * SHADES))] ?? "#fff";
      ctx.globalAlpha = clamp((cap - outer) * 9, 0, 0.9);
      ctx.beginPath();
      ctx.arc((bar.x + bar.nx * cap) * radius, (bar.y + bar.ny * cap) * radius, thick / 2, 0, TAU);
      ctx.fill();
    }
  };

  const drawBloom = () => {
    if (!near || !far) return;
    near.clearRect(0, 0, w, h);
    near.save();
    centre(near);
    drawBars(near, pitch * 1.1, 0.05, 0.95);
    near.restore();
    far.clearRect(0, 0, w, h);
    far.drawImage(near.canvas, 0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = 0.34;
    ctx.drawImage(near.canvas, 0, 0, w, h);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(far.canvas, 0, 0, w, h);
  };

  const render = () => {
    clocks.set(canvas, tick);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = blend;
    if (blend === "lighter") {
      ctx.save();
      centre(ctx);
      ctx.scale(1, 0.62);
      ctx.fillStyle = glow;
      ctx.fillRect(-radius * 3.4, -radius * 3.4, radius * 6.8, radius * 6.8);
      ctx.restore();
    }

    drawBloom();
    ctx.save();
    centre(ctx);
    drawBars(ctx, thick, 0.26, 0.74);
    drawCaps();
    ctx.restore();
  };

  // Long enough for the bars and caps to settle into the picture they would have by now.
  tick -= 240;
  const stop = loop(step, { render, warmup: 240 });

  return () => {
    stop();
    events.abort();
  };
};

/** An infinity sign built from equaliser bars; a rainbow of energy runs along it and makes them leap. */
export function SpectrumInfinity({
  bars = 200,
  leap = 1,
  pulses = 1,
  colors = DEFAULT_COLORS,
  background = "#16041f",
  interactive = true,
  ...rest
}: SpectrumInfinityProps) {
  const options: SpectrumOptions = {
    bars: toInt(bars, 200, 60, 320),
    leap: toNumber(leap, 1, 0.3, 1.5),
    pulses: toInt(pulses, 1, 1, 3),
    colors: (colors.length > 0 ? colors : DEFAULT_COLORS).slice(0, 8),
    background,
    interactive: Boolean(interactive),
  };
  return (
    <CanvasHost
      {...rest}
      setup={setupSpectrum}
      options={options}
      // A rebuild picks the clock up where it was, so new settings show even while paused.
      resetKey={Object.values(options).join("|")}
      followsPointer={options.interactive}
      defaultHeight={360}
      label="An infinity sign of leaping equaliser bars"
    />
  );
}
