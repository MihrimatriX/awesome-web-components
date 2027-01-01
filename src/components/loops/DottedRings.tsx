"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { clamp, type Point, TAU, toInt, toNumber } from "../core/utils";

export interface DottedRingsProps extends CanvasEffectProps {
  /** Dots on each ring (16–96). @default 44 */
  dots?: number;
  /** Every n-th dot that reaches the top jumps across (1–8). Lower is busier. @default 3 */
  jumpEvery?: number;
  /** Dot size multiplier (0.4–2). @default 1 */
  dotSize?: number;
  /** Colour of the dots on the first ring. @default "#4dff88" */
  color?: string;
  /** Colour of the dots on the second ring; dots change over in mid-air. @default "#1fe5c3" */
  secondColor?: string;
  /** Backdrop colour. @default "#050d09" */
  background?: string;
}

interface RingsOptions {
  dots: number;
  jumpEvery: number;
  dotSize: number;
  color: string;
  secondColor: string;
  background: string;
}

const STEPS_PER_TURN = 660;
const FLIGHT_STEPS = 104;
/** Dots kick off outwards from the upper right of a ring and drop onto the other's upper left. */
const LAUNCH = -TAU * 0.16;
const LAND = -TAU * 0.34;
const VACANT_TURN = 0.5 + (LAND - LAUNCH) / TAU;
const TRAIL = 13;

/** Turns done so far, kept per canvas so a rebuild (resize, new colour) carries on where it was. */
const clocks = new WeakMap<HTMLCanvasElement, number>();

const modulo = (value: number, size: number) => ((value % size) + size) % size;

/** Adding light to a light backdrop shows nothing, so there the dots are painted over it. */
function isLight(color: string): boolean {
  const pixel = document.createElement("canvas");
  pixel.width = 1;
  pixel.height = 1;
  const ctx = pixel.getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return a > 127 && r * 0.3 + g * 0.59 + b * 0.11 > 140;
}

/** A soft glow in any CSS colour, by default with a solid dot in the middle. */
function dotSprite(color: string, size: number, core = 0.125): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;
  const half = size / 2;
  const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
  glow.addColorStop(0, "rgba(0,0,0,.62)");
  glow.addColorStop(0.22, "rgba(0,0,0,.3)");
  glow.addColorStop(0.5, "rgba(0,0,0,.09)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(half, half, size * core, 0, TAU);
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

const setupRings: CanvasSetup<RingsOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  options,
}) => {
  const { dots: n, jumpEvery: every, dotSize, color, secondColor, background } = options();

  // Laid out along the long side: rings next to each other, or stacked in a portrait box.
  const upright = h > w * 1.1;
  const long = upright ? h : w;
  const short = upright ? w : h;
  const radius = Math.min(short / 3.35, long / 5.7);
  const reach = Math.min((long - radius * 2.5) / 2, radius * 1.85);
  const centers: readonly [Point, Point] = [
    { x: -reach, y: 0 },
    { x: reach, y: 0 },
  ];

  const spacing = (TAU * radius) / n;
  const dotRadius = Math.min(Math.max(1, radius * 0.03) * dotSize, spacing * 0.42);
  const spriteSize = Math.max(16, Math.ceil(dotRadius * 8 * dpr));
  const sprites = [dotSprite(color, spriteSize), dotSprite(secondColor, spriteSize)] as const;
  const light = isLight(background);
  // The bright heart of a dot; on a light backdrop it is the dot's own colour instead.
  const white = light ? null : dotSprite("#fff", spriteSize);
  const halos = [dotSprite(color, 128, 0), dotSprite(secondColor, 128, 0)] as const;

  // Time runs in slots: one unit is the time the ring takes to move on by one dot. An empty
  // slot and a flying dot meet at the landing point only if the flight lasts this long:
  const vacant = VACANT_TURN * n;
  const wanted = (FLIGHT_STEPS / STEPS_PER_TURN) * n;
  const half = every / 2;
  const flight =
    vacant +
    half +
    every *
      Math.max(
        Math.ceil(-(vacant + half) / every) + 1,
        Math.round((wanted - vacant - half) / every),
      );

  const handle = radius * 1.02;
  // Like a throw: quick off the ring, slow over the top, quick again on the way down.
  const endSlope = 1.3;

  const onRing = (ring: 0 | 1, angle: number): Point => ({
    x: centers[ring].x + Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
  });
  const launchAngle = (ring: 0 | 1) => LAUNCH + ring * Math.PI;
  const landAngle = (ring: 0 | 1) => LAND + (ring === 0 ? 0 : Math.PI);

  /** Where a dot that took off from `ring` is, `age` slots after take-off. */
  const place = (ring: 0 | 1, age: number): Point => {
    const other = ring === 0 ? 1 : 0;
    const from = launchAngle(ring);
    const to = landAngle(ring);
    if (age <= 0) return onRing(ring, from + (age / n) * TAU);
    if (age >= flight) return onRing(other, to + ((age - flight) / n) * TAU);
    const t = age / flight;
    const p = t * (endSlope + t * (3 - 3 * endSlope + t * (2 * endSlope - 2)));
    const a = onRing(ring, from);
    const b = onRing(other, to);
    const q = 1 - p;
    const k0 = q * q * q;
    const k1 = 3 * q * q * p;
    const k2 = 3 * q * p * p;
    const k3 = p * p * p;
    return {
      x:
        k0 * a.x +
        k1 * (a.x + Math.cos(from) * handle) +
        k2 * (b.x + Math.cos(to) * handle) +
        k3 * b.x,
      y:
        k0 * a.y +
        k1 * (a.y + Math.sin(from) * handle) +
        k2 * (b.y + Math.sin(to) * handle) +
        k3 * b.y,
    };
  };

  const stamp = (sprite: HTMLCanvasElement | null, at: Point, size: number, alpha: number) => {
    if (!sprite || alpha < 0.01) return;
    const d = size * dotRadius * 8;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, at.x - d / 2, at.y - d / 2, d, d);
  };

  const drawRing = (ring: 0 | 1, time: number) => {
    const sprite = sprites[ring];
    for (let slot = 0; slot < n; slot += 1) {
      const passes = Math.floor((time - slot) / n);
      const crossing = slot + n * passes;
      const age = time - crossing;
      const at = onRing(ring, launchAngle(ring) + (age / n) * TAU);
      const left = modulo(crossing, every) === 0;

      if (left && age < vacant) {
        // The empty socket dims once its dot is gone.
        stamp(sprite, at, 0.5, 0.2);
        continue;
      }
      const landed = left ? Math.exp(-(age - vacant) / (n * 0.045)) : 0;
      const leaving =
        modulo(crossing + n, every) === 0 ? clamp(1 - (n - age) / (n * 0.07), 0, 1) : 0;
      const lift = Math.max(landed, leaving * leaving);
      stamp(sprite, at, 1 + lift * 0.7, 0.82 + lift * 0.18);
      if (lift > 0.02) stamp(white, at, 0.9 + lift * 0.3, lift * 0.75);
    }
  };

  const drawFlights = (ring: 0 | 1, time: number) => {
    const from = sprites[ring];
    const to = sprites[ring === 0 ? 1 : 0];
    const gap = n * 0.0062;
    const newest = Math.floor(time / every) * every;
    for (let start = newest; time - start < flight + gap * TRAIL; start -= every) {
      const age = time - start;
      for (let i = TRAIL; i >= 0; i -= 1) {
        const then = age - i * gap;
        if (then < 0 || then > flight) continue;
        const progress = then / flight;
        const fade = (1 - i / (TRAIL + 1)) ** 2;
        const high = Math.sin(progress * Math.PI);
        const at = place(ring, then);
        const size = (i === 0 ? 1.7 : 0.45 + fade * 0.85) + high * 0.35 * fade;
        const alpha = i === 0 ? 1 : fade * 0.5;
        const mix = clamp(progress * 1.8 - 0.4, 0, 1);
        stamp(from, at, size, alpha * (1 - mix));
        stamp(to, at, size, alpha * mix);
        if (i === 0) stamp(white, at, 1.15 + high * 0.3, 0.8);
      }
    }
  };

  let turns = clocks.get(canvas) ?? 0.37;

  const render = () => {
    clocks.set(canvas, turns);
    const time = turns * n;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    if (upright) ctx.rotate(Math.PI / 2);
    if (!light) ctx.globalCompositeOperation = "lighter";
    // Each ring lights the air around it in its own colour.
    ctx.globalAlpha = 0.16;
    const air = radius * 3.6;
    for (const ring of [0, 1] as const) {
      ctx.drawImage(halos[ring], centers[ring].x - air / 2, -air / 2, air, air);
    }
    drawRing(0, time);
    drawRing(1, time - half);
    drawFlights(0, time);
    drawFlights(1, time - half);
    ctx.restore();
  };

  return loop(
    () => {
      turns += 1 / STEPS_PER_TURN;
    },
    { render, warmup: 0 },
  );
};

/** Two slowly turning rings of glowing dots that keep throwing dots to each other. */
export function DottedRings({
  dots = 44,
  jumpEvery = 3,
  dotSize = 1,
  color = "#4dff88",
  secondColor = "#1fe5c3",
  background = "#050d09",
  ...rest
}: DottedRingsProps) {
  const options: RingsOptions = {
    dots: toInt(dots, 44, 16, 96),
    jumpEvery: toInt(jumpEvery, 3, 1, 8),
    dotSize: toNumber(dotSize, 1, 0.4, 2),
    color,
    secondColor,
    background,
  };
  return (
    <CanvasHost
      {...rest}
      setup={setupRings}
      options={options}
      // The scene holds no state but its clock, so a rebuild is invisible and works while paused.
      resetKey={Object.values(options).join("|")}
      defaultHeight={360}
      label="Two rings of glowing dots exchanging dots along arcs"
    />
  );
}
