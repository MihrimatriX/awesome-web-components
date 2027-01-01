"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, type Point, rand, TAU, toNumber } from "../core/utils";

export type GlowDotGridPattern = "cycle" | "ripple" | "diagonal" | "spiral";

export interface GlowDotGridProps extends CanvasEffectProps, InteractiveProps {
  /** Colour of the lit dots; the resting dots and the background are dark tints of it. @default "#8cff1a" */
  color?: string;
  /** Distance between dots in a medium-sized box, in pixels (12–60). It scales gently with the box. @default 19 */
  gap?: number;
  /** Shape of the waves. `"cycle"` takes the three shapes in turn. @default "cycle" */
  pattern?: GlowDotGridPattern;
  /** Seconds between the automatic waves (0.5 or more); `0` leaves them to clicks and taps. @default 2.8 */
  interval?: number;
}

type Rgb = readonly [number, number, number];
type Shape = Exclude<GlowDotGridPattern, "cycle">;

interface DotGridOptions {
  color: string;
  gap: number;
  pattern: GlowDotGridPattern;
  interval: number;
  interactive: boolean;
  speed: number;
  /** Moving, held by `paused`, or a still picture because of reduced motion. */
  motion: "moving" | "paused" | "reduced";
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Wave {
  age: number;
  /** Steps until the wave reaches each dot. */
  delays: Float32Array;
  /** Strength of the pulses, which follow each other `period` steps apart. */
  pulses: readonly number[];
  /** How far each dot is between two pulses' strengths (0–1); lets spiral arms fade in and out. */
  blend: Float32Array;
  period: number;
  end: number;
  /** Below 1 and falling once newer waves push this one out. */
  strength: number;
}

interface Sprites {
  background: HTMLCanvasElement;
  /** Every dot size side by side, so a frame copies pixels instead of scaling them. */
  strip: HTMLCanvasElement;
  /** Flat look of each size, for dots too small to show shading. */
  flat: ReadonlyArray<{ radius: number; fill: string }>;
  halo: HTMLCanvasElement;
}

const DEFAULT_COLOR = "#8cff1a";
const SHAPES: readonly Shape[] = ["ripple", "diagonal", "spiral"];
const LEVELS = 56;
/** From this size on a dot is large enough to show its shading. */
const SHADED_LEVEL = 26;
/** Energy of the largest dot; above 1 so the swell can overshoot a little. */
const PEAK = 1.14;
const ATTACK = 15;
const RELEASE = 40;
/** Each list ends with a 0: the strength fades towards the next entry. */
const SHAPE_PULSES: Record<Shape, readonly number[]> = {
  ripple: [1, 0.62, 0.34, 0],
  diagonal: [1, 0.5, 0],
  spiral: [0, 1, 1, 0.85, 0],
};
/** Waves at full strength; clicking for more fades out the oldest. */
const MAX_WAVES = 5;
/** Shortest time between automatic waves, in seconds: below it they only blur together. */
const MIN_INTERVAL = 0.5;
const MAX_DOTS = 2800;
/** Steps into a ripple at which a single picture of it looks best. */
const STILL_AGE = 78;

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: width === 1 });
  return { canvas, ctx: ctx as CanvasRenderingContext2D };
}

/** Any CSS colour as RGB, painted and read back; an invalid one gives the fallback. */
function parseColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1, 1);
  ctx.fillStyle = fallback;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

const rgba = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r},${g},${b},${alpha})`;

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  Math.round(from[0] + (to[0] - from[0]) * amount),
  Math.round(from[1] + (to[1] - from[1]) * amount),
  Math.round(from[2] + (to[2] - from[2]) * amount),
];

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Quick swell with a slight overshoot, then a long soft release. */
function envelope(age: number): number {
  if (age <= 0 || age >= ATTACK + RELEASE) return 0;
  if (age < ATTACK) {
    const back = age / ATTACK - 1;
    return 1 + 3.1 * back ** 3 + 2.1 * back ** 2;
  }
  return 1 - smooth((age - ATTACK) / RELEASE);
}

const setupDotGrid: CanvasSetup<DotGridOptions> = ({
  loop,
  canvas,
  ctx,
  width,
  height,
  dpr,
  scale,
  options,
  pointer,
}) => {
  // Everything below is in device pixels: whole ones, so each dot stays crisp.
  const w = canvas.width;
  const h = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const wanted = options().gap * clamp(scale, 0.66, 1.6) * dpr;
  const gap = Math.max(6, Math.round(Math.max(wanted, Math.sqrt((w * h) / MAX_DOTS))));
  const columns = Math.max(1, Math.floor(w / gap));
  const rows = Math.max(1, Math.floor(h / gap));
  const left = Math.round((w - (columns - 1) * gap) / 2);
  const top = Math.round((h - (rows - 1) * gap) / 2);
  const count = columns * rows;
  const diagonal = Math.hypot(w, h);
  const cell = gap + 2;
  const dotOffset = Math.floor(cell / 2);
  /** The glow is drawn small and scaled up, which blurs it for free. */
  const shrink = Math.max(1, gap / 5);

  const light = surface(w / shrink, h / shrink);
  const haloSize = (gap * 3.3) / shrink;
  const energy = new Float32Array(count);
  const waves: Wave[] = [];
  let time = rand(0, 1000);
  let untilNext = 0;
  let turn = 0;
  let paintedColor = "";
  let sprites: Sprites | undefined;

  const touch = { x: w / 2, y: h / 2, targetX: w / 2, targetY: h / 2, power: 0, target: 0 };

  const buildSprites = (color: string): Sprites => {
    const tint = parseColor(color, DEFAULT_COLOR);

    const background = surface(w, h);
    const base = background.ctx.createRadialGradient(
      w / 2,
      h / 2,
      0,
      w / 2,
      h / 2,
      diagonal * 0.55,
    );
    base.addColorStop(0, rgba(mix(BLACK, tint, 0.085)));
    base.addColorStop(1, rgba(mix(BLACK, tint, 0.03)));
    background.ctx.fillStyle = base;
    background.ctx.fillRect(0, 0, w, h);

    const strip = surface(cell * (LEVELS + 1), cell);
    const rest = Math.max(0.9 * dpr, gap * 0.068);
    const full = gap * 0.43;
    const flat: Array<{ radius: number; fill: string }> = [];
    for (let level = 0; level <= LEVELS; level += 1) {
      const e = (level / LEVELS) * PEAK;
      const radius = rest + (full - rest) * e;
      const x = level * cell + cell / 2;
      const lit = mix(mix(BLACK, tint, 0.4), tint, smooth(Math.min(1, 0.06 + e * 1.15)));
      flat.push({ radius, fill: rgba(lit) });
      const heart = mix(lit, WHITE, clamp(e * 1.5 - 0.72, 0, 0.8));
      const fill = strip.ctx.createRadialGradient(
        x,
        cell / 2 - radius * 0.18,
        0,
        x,
        cell / 2,
        radius,
      );
      fill.addColorStop(0, rgba(heart));
      fill.addColorStop(0.34, rgba(mix(heart, lit, 0.45)));
      fill.addColorStop(0.78, rgba(lit));
      fill.addColorStop(1, rgba(mix(lit, BLACK, 0.16)));
      strip.ctx.fillStyle = fill;
      strip.ctx.beginPath();
      strip.ctx.arc(x, cell / 2, radius, 0, TAU);
      strip.ctx.fill();
    }

    // Resting dots are part of the background, so only the others are drawn every frame.
    for (let i = 0; i < count; i += 1) {
      const x = left + (i % columns) * gap - dotOffset;
      const y = top + Math.floor(i / columns) * gap - dotOffset;
      background.ctx.drawImage(strip.canvas, 0, 0, cell, cell, x, y, cell, cell);
    }

    const halo = surface(64, 64);
    const fade = halo.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (let i = 0; i <= 8; i += 1) fade.addColorStop(i / 8, rgba(tint, (1 - i / 8) ** 2.2));
    halo.ctx.fillStyle = fade;
    halo.ctx.fillRect(0, 0, 64, 64);

    return { background: background.canvas, strip: strip.canvas, flat, halo: halo.canvas };
  };

  const createWave = (shape: Shape, origin: Point): Wave => {
    const delays = new Float32Array(count);
    const blend = new Float32Array(count);
    // Bands stay narrow next to the box, yet a wide hero is not crossed too slowly.
    const pace = Math.max(Math.min(w, h) / 88, diagonal / 190, gap * 0.14);
    const spiral = shape === "spiral";
    const period = spiral ? 62 : 44;
    const pulses = SHAPE_PULSES[shape];
    const spin = Math.random() < 0.5 ? 1 : -1;
    const armSpacing = Math.max(gap * 7, Math.min(w, h) * 0.62);
    let last = 0;

    for (let i = 0; i < count; i += 1) {
      const dx = left + (i % columns) * gap - origin.x;
      const dy = top + Math.floor(i / columns) * gap - origin.y;
      let delay: number;
      if (shape === "ripple") {
        delay = Math.hypot(dx, dy) / pace;
      } else if (shape === "diagonal") {
        // A bright seam through the origin that opens to both sides.
        delay = Math.abs(dx + dy * spin) / Math.SQRT2 / (pace * 0.85);
      } else {
        // Two arms: one turn of the angle is two periods, so the arms join up seamlessly.
        const angle = ((spin * Math.atan2(dy, dx)) / TAU + 1) % 1;
        const radius = Math.hypot(dx, dy);
        blend[i] = (angle * 2) % 1;
        delay = (blend[i]! + radius / armSpacing) * period;
      }
      // A little unevenness keeps the front from looking ruled.
      delays[i] = delay + Math.random() * 4;
      last = Math.max(last, delay);
    }
    return {
      age: 0,
      delays,
      blend,
      pulses,
      period,
      strength: 1,
      end: last + 5 + period * (pulses.length - 1) + ATTACK + RELEASE,
    };
  };

  const startWave = (origin: Point, age = 0) => {
    const { pattern, interval } = options();
    const shape = pattern === "cycle" ? SHAPES[turn % SHAPES.length]! : pattern;
    turn += 1;
    untilNext = interval * 60;
    // Cutting a wave off would make its dots blink, unless clicks come faster than it can fade.
    if (waves.length >= MAX_WAVES * 2) waves.shift();
    const strong = waves.filter((wave) => wave.strength === 1);
    if (strong.length >= MAX_WAVES) strong[0]!.strength = 0.95;
    const wave = createWave(shape, origin);
    wave.age = age;
    waves.push(wave);
  };

  const sample = () => {
    const near = 1 / (2 * (gap * 2.3) ** 2);
    for (let i = 0; i < count; i += 1) {
      const column = i % columns;
      const row = Math.floor(i / columns);
      // A faint drifting shimmer, so the grid is alive between waves.
      const idle =
        Math.sin(column * 0.31 + time * 0.021) +
        Math.sin(row * 0.43 - column * 0.17 - time * 0.017);
      let dark = 1 - Math.max(0, idle - 0.5) * 0.1;
      let swell = 0;
      for (const wave of waves) {
        const local = wave.age - wave.delays[i]!;
        if (local <= 0) continue;
        const pulse = Math.floor(local / wave.period);
        // The release of a pulse can still ring while the next one begins.
        for (let p = Math.max(0, pulse - 1); p <= pulse && p < wave.pulses.length - 1; p += 1) {
          const from = wave.pulses[p]!;
          const strength = from + (wave.pulses[p + 1]! - from) * wave.blend[i]!;
          swell = Math.max(swell, envelope(local - p * wave.period) * strength * wave.strength);
        }
      }
      if (touch.power > 0.01) {
        const dx = left + column * gap - touch.x;
        const dy = top + row * gap - touch.y;
        dark *= 1 - 0.62 * touch.power * Math.exp(-(dx * dx + dy * dy) * near);
      }
      energy[i] = Math.min(PEAK, Math.max(swell, 1 - dark * (1 - Math.min(1, swell))));
    }
  };

  const step = () => {
    const { speed, interval, interactive } = options();
    if (!interactive) touch.target = 0;
    time += speed;
    for (let i = waves.length - 1; i >= 0; i -= 1) {
      const wave = waves[i]!;
      wave.age += speed;
      if (wave.strength < 1) wave.strength -= 0.05 * Math.max(speed, 0.5);
      if (wave.age > wave.end || wave.strength <= 0) waves.splice(i, 1);
    }
    untilNext = Math.min(untilNext - speed, interval * 60);
    if (interval > 0 && untilNext <= 0) {
      startWave({ x: w * rand(0.12, 0.88), y: h * rand(0.15, 0.85) });
    }
    touch.x += (touch.targetX - touch.x) * 0.2;
    touch.y += (touch.targetY - touch.y) * 0.2;
    touch.power += (touch.target - touch.power) * 0.09;
  };

  const render = () => {
    const { color } = options();
    if (!sprites || color !== paintedColor) {
      sprites = buildSprites(color);
      paintedColor = color;
    }
    sample();
    const { background, strip, flat, halo } = sprites;

    ctx.globalAlpha = 1;
    ctx.drawImage(background, 0, 0);

    // Painted over each other rather than added up: added light would drift to yellow.
    light.ctx.clearRect(0, 0, light.canvas.width, light.canvas.height);
    for (let i = 0; i < count; i += 1) {
      const e = energy[i]!;
      // Every other dot, like a chessboard: the halos are wide enough to hide it.
      if (e < 0.14 || ((i % columns) ^ Math.floor(i / columns)) & 1) continue;
      light.ctx.globalAlpha = Math.min(1, e * e * 0.75);
      const x = (left + (i % columns) * gap) / shrink;
      const y = (top + Math.floor(i / columns) * gap) / shrink;
      light.ctx.drawImage(halo, x - haloSize / 2, y - haloSize / 2, haloSize, haloSize);
    }
    ctx.globalAlpha = 0.88;
    ctx.drawImage(light.canvas, 0, 0, w, h);
    ctx.globalAlpha = 1;

    for (let i = 0; i < count; i += 1) {
      const level = Math.round((energy[i]! / PEAK) * LEVELS);
      if (level === 0) continue;
      const x = left + (i % columns) * gap;
      const y = top + Math.floor(i / columns) * gap;
      if (level < SHADED_LEVEL) {
        // A plain circle costs a tenth of an image copy.
        const { radius, fill } = flat[level]!;
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(x - dotOffset + cell / 2, y - dotOffset + cell / 2, radius, 0, TAU);
        ctx.fill();
        continue;
      }
      ctx.drawImage(strip, level * cell, 0, cell, cell, x - dotOffset, y - dotOffset, cell, cell);
    }
  };

  const toDevice = (event: MouseEvent): Point => {
    const point = pointer(event as PointerEvent);
    return { x: (point.x * w) / width, y: (point.y * h) / height };
  };
  const onClick = (event: MouseEvent) => {
    const { interactive, motion } = options();
    if (!interactive || motion === "paused") return;
    if (motion === "moving") {
      startWave(toDevice(event));
      return;
    }
    // Reduced motion: the wave appears where the user tapped, as a still picture.
    waves.length = 0;
    startWave(toDevice(event), STILL_AGE);
    render();
  };
  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const point = toDevice(event);
    if (touch.power < 0.05) {
      touch.x = point.x;
      touch.y = point.y;
    }
    touch.targetX = point.x;
    touch.targetY = point.y;
    touch.target = 1;
  };
  const onLeave = () => {
    touch.target = 0;
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("click", onClick, { signal });
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  // The first picture already shows a wave in full swing.
  startWave({ x: w * 0.66, y: h * 0.5 }, STILL_AGE);
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, nativeSpeed: true });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** A grid of dots that swells into large glowing ones in waves: ripples, diagonals and spirals. */
export function GlowDotGrid({
  color = DEFAULT_COLOR,
  gap = 19,
  pattern = "cycle",
  interval = 2.8,
  interactive = true,
  speed,
  ...rest
}: GlowDotGridProps) {
  const repaint = useRef<(() => void) | null>(null);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const spacing = toNumber(gap, 19, 12, 60);
  const wait = toNumber(interval, 2.8, 0, 60);
  const rate = toNumber(speed, 1, 0, 4);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new colour redraws a paused scene
  useEffect(() => repaint.current?.(), [color]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupDotGrid}
      resetKey={String(spacing)}
      options={{
        color,
        gap: spacing,
        pattern: pattern === "cycle" || SHAPES.includes(pattern) ? pattern : "cycle",
        interval: wait > 0 ? Math.max(wait, MIN_INTERVAL) : 0,
        interactive: Boolean(interactive),
        speed: rate,
        motion: rest.paused || rate === 0 ? "paused" : stopped ? "reduced" : "moving",
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={360}
      label="Grid of dots lighting up in waves"
    />
  );
}
