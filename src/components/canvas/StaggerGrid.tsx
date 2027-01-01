"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, type Point, seededRandom, TAU, toInt, toNumber } from "../core/utils";

export type StaggerGridFormation = "ring" | "grid" | "burst" | "spiral";

export interface StaggerGridProps extends CanvasEffectProps, InteractiveProps {
  /** Number of dots, scaled by the quality budget (300–6000). @default 3000 */
  dots?: number;
  /** CSS colours the dots run through; the last leads back to the first. @default six bright colours from pink to violet */
  colors?: readonly string[];
  /** Background colour. @default "#0d0a1c" */
  background?: string;
  /** Formations the dots take in turn; with one they hold it. @default ["ring", "grid", "burst", "spiral"] */
  formations?: readonly StaggerGridFormation[];
  /** Seconds between the automatic changes (2 or more); `0` leaves them to clicks and taps. @default 3.6 */
  interval?: number;
}

type Rgb = readonly [number, number, number];

interface StaggerOptions {
  dots: number;
  colors: readonly string[];
  /** The colours as text: an array written inline is new on every render. */
  colorKey: string;
  background: string;
  formations: readonly StaggerGridFormation[];
  interval: number;
  interactive: boolean;
  /** Moving, held by `paused`, or a still picture because of reduced motion. */
  motion: "moving" | "paused" | "reduced";
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

/** The place of a dot in a formation, measured from the middle of the box. */
interface Slot {
  x: number;
  y: number;
  layer: number;
  /** Place in the run of colours, 0–1; the run is closed, so 0 and 1 are the same. */
  tint: number;
  size: number;
}

/** One value per dot for the formation it leaves or the one it joins. */
interface Places {
  x: Float32Array;
  y: Float32Array;
  layer: Uint8Array;
  tint: Float32Array;
  size: Float32Array;
  /** 1 for the dots of the resting field. */
  faint: Uint8Array;
}

const DEFAULT_COLORS = ["#ff2f6d", "#ff8a1f", "#ffe14d", "#26e0a4", "#26a7ff", "#a254ff"];
const DEFAULT_BACKGROUND = "#0d0a1c";
const ALL: readonly StaggerGridFormation[] = ["ring", "grid", "burst", "spiral"];
const TINTS = 72;
const SECTORS = 40;
/** Steps a dot travels, and the longest it waits for the wave to reach it. */
const TRAVEL = 62;
const WAIT = 52;
/** Seconds a formation needs to come together. */
const MIN_INTERVAL = 2;

/** Layers turn as one piece. The first never moves: it holds the grid and dots caught in flight. */
const LAYERS = [
  { turn: 0, breath: 0, beat: 0 },
  { turn: 0.0034, breath: 0.03, beat: 0.03 },
  { turn: 0.0014, breath: 0.07, beat: 0.045 },
  { turn: -0.0055, breath: 0.03, beat: 0.024 },
] as const;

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

/** A closed run through the colours, so turning shapes show no seam. */
function buildTints(colors: readonly string[]): string[] {
  const stops = colors.map((color, k) =>
    parseColor(color, DEFAULT_COLORS[k % DEFAULT_COLORS.length]!),
  );
  return Array.from({ length: TINTS }, (_, k) => {
    const place = (k / TINTS) * stops.length;
    const from = stops[Math.floor(place)]!;
    const to = stops[(Math.floor(place) + 1) % stops.length]!;
    const part = place % 1;
    const channel = (c: 0 | 1 | 2) => Math.round(from[c] + (to[c] - from[c]) * part);
    return `rgb(${channel(0)},${channel(1)},${channel(2)})`;
  });
}

const createPlaces = (count: number): Places => ({
  x: new Float32Array(count),
  y: new Float32Array(count),
  layer: new Uint8Array(count),
  tint: new Float32Array(count),
  size: new Float32Array(count),
  faint: new Uint8Array(count),
});

/** Slow start, fast middle, and a soft landing a touch past the goal. */
function ease(t: number): number {
  const s = t * t * t * (t * (t * 6 - 15) + 10);
  return s + Math.sin(t * Math.PI) * 0.06 * t * t;
}

/** Sorts by direction in coarse sectors, and by distance inside each one. */
function bySector<T>(items: readonly T[], at: (item: T) => Point): T[] {
  const keyed = items.map((item) => {
    const { x, y } = at(item);
    return { item, angle: Math.atan2(y, x), radius: x * x + y * y };
  });
  keyed.sort((a, b) => a.angle - b.angle);
  const size = Math.ceil(keyed.length / SECTORS);
  const sorted: T[] = [];
  for (let k = 0; k < keyed.length; k += size) {
    const sector = keyed.slice(k, k + size).sort((a, b) => a.radius - b.radius);
    for (const { item } of sector) sorted.push(item);
  }
  return sorted;
}

const setupStagger: CanvasSetup<StaggerOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density,
  options,
  pointer,
}) => {
  const wanted = Math.max(200, options().dots * density);
  const gap = Math.sqrt((w * h) / wanted);
  const columns = Math.max(4, Math.round(w / gap));
  const rows = Math.max(4, Math.round(h / gap));
  const count = columns * rows;
  const stepX = w / columns;
  const stepY = h / rows;
  const dot = Math.min(stepX, stepY) * 0.25;
  const diagonal = Math.hypot(w, h);

  const reach = Math.min(w, h) * 0.5;
  // Long boxes stretch the shapes a little, so they do not get lost in the middle.
  const wide = clamp((w / h) * 0.8, 1, 1.4);
  const tall = clamp((h / w) * 0.8, 1, 1.4);

  const random = seededRandom(523);
  const leaving = createPlaces(count);
  const joining = createPlaces(count);
  const start = new Float32Array(count);
  const phase = Float32Array.from({ length: count }, () => random());
  const gridX = (i: number) => ((i % columns) + 0.5) * stepX - w / 2;
  const gridY = (i: number) => (Math.floor(i / columns) + 0.5) * stepY - h / 2;

  /** Dots shrink where a shape is small for their number, as in a long flat box. */
  const crowd = clamp((Math.sqrt((reach * reach * wide * tall) / count) / gap) * 2.24, 0.45, 1.1);

  // A part of the dots stays behind as a faint field, so the grid never quite goes away.
  // Long boxes leave more of them: there the shapes cover less of the picture.
  const staying = clamp(0.1 + 0.1 * Math.max(w / h, h / w), 0.24, 0.5);
  const field: number[] = [];
  const troupe: number[] = [];
  for (let i = 0; i < count; i += 1) (random() < staying ? field : troupe).push(i);

  const matrix = LAYERS.map(() => ({ c: 1, s: 0 }));
  const heads = new Int32Array(TINTS * 2);
  const nexts = new Int32Array(count);
  const px = new Float32Array(count);
  const py = new Float32Array(count);
  const pr = new Float32Array(count);

  const bloom = surface(w / 7, h / 7);
  let time = 0;
  let turn = 0;
  let untilNext = 0;
  let tints: string[] = [];
  let paintedColors: string | undefined;
  let glow = 0;
  let paintedBackground: string | undefined;
  const hand = { x: 0, y: 0, power: 0, inside: false };

  const gridSlot = (i: number): Slot => {
    const x = gridX(i);
    const y = gridY(i);
    return {
      x: x / wide,
      y: y / tall,
      layer: 0,
      tint: 0.62 + (x / w) * 0.55 + (y / h) * 0.35,
      size: 1.12,
    };
  };

  const polar = (
    angle: number,
    radius: number,
    layer: number,
    tint: number,
    size: number,
  ): Slot => ({
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
    layer,
    tint,
    size: size * crowd,
  });

  /** Slots of a formation, about `total` of them and never fewer. */
  const shape = (formation: StaggerGridFormation, total: number): Slot[] => {
    const slots: Slot[] = [];
    if (formation === "ring") {
      const circles = Math.max(6, Math.round(Math.sqrt(total) / 3.9));
      const at = (k: number) => 0.45 + 0.53 * (k / (circles - 1));
      let length = 0;
      for (let k = 0; k < circles; k += 1) length += at(k);
      for (let k = 0; k < circles; k += 1) {
        const around = Math.ceil((total * at(k)) / length);
        const middle = 1 - Math.abs((k / (circles - 1)) * 2 - 1);
        for (let n = 0; n < around; n += 1) {
          const share = n / around;
          // Six soft petals, each circle a little further round than the last.
          const wave = Math.sin(share * TAU * 6 + k * 0.42) * 0.042;
          slots.push(
            polar(
              share * TAU + k * 0.05,
              reach * (at(k) + wave) * 0.91,
              1,
              share + k * 0.03,
              0.62 + middle * 0.85,
            ),
          );
        }
      }
    } else if (formation === "burst") {
      const rays = Math.max(24, Math.round(Math.sqrt(total) * 1.15));
      const along = Math.ceil(total / rays);
      for (let k = 0; k < rays; k += 1) {
        const length = [1.75, 1.15, 1.42, 0.98][k % 4]!;
        for (let n = 0; n < along; n += 1) {
          const t = (n + 0.5) / along;
          slots.push(
            polar(
              (k / rays) * TAU,
              reach * (0.13 + (length - 0.13) * t ** 1.35),
              2,
              0.95 + t * 0.62 + (k % 4) * 0.02,
              0.35 + t ** 1.4 * 1.5,
            ),
          );
        }
      }
    } else {
      const arms = 5;
      const strands = Math.max(4, Math.round(Math.sqrt(total) / 7));
      const along = Math.ceil(total / (arms * strands));
      for (let arm = 0; arm < arms; arm += 1) {
        for (let strand = 0; strand < strands; strand += 1) {
          const side = (strand / (strands - 1)) * 2 - 1;
          for (let n = 0; n < along; n += 1) {
            const t = (n + 0.5) / along;
            const angle = (arm / arms) * TAU + t ** 0.8 * 4.1 + side * 0.34 * (1 - t * 0.35);
            slots.push(
              polar(
                angle,
                reach * (0.06 + 1.06 * t ** 0.85),
                3,
                arm / arms + t * 0.22,
                (1.35 - Math.abs(side) * 0.75) * (0.45 + 0.75 * Math.sin(Math.PI * t ** 0.7)),
              ),
            );
          }
        }
      }
    }
    return slots;
  };

  /** Gives each dot the nearest free slot, roughly: by direction first, then by distance. */
  const pair = (dots: readonly number[], slots: Slot[]): Array<[number, Slot]> => {
    const spread = slots.length / dots.length;
    const chosen = dots.map((_, k) => slots[Math.floor(k * spread)]!);
    const from = bySector(dots, (i) => ({ x: gridX(i) / wide, y: gridY(i) / tall }));
    const to = bySector(chosen, (slot) => slot);
    return from.map((i, k) => [i, to[k]!]);
  };

  const place = (into: Places, i: number, slot: Slot) => {
    into.x[i] = slot.x;
    into.y[i] = slot.y;
    into.layer[i] = slot.layer;
    into.tint[i] = slot.tint;
    into.size[i] = slot.size;
  };

  const resolve = () => {
    for (let k = 0; k < LAYERS.length; k += 1) {
      const { turn: rate, breath, beat } = LAYERS[k]!;
      const grow = 1 + breath * Math.sin(time * beat);
      matrix[k]!.c = Math.cos(time * rate) * grow;
      matrix[k]!.s = Math.sin(time * rate) * grow;
    }
    const wave = time * 0.05;
    for (let i = 0; i < count; i += 1) {
      const t = clamp((time - start[i]!) / TRAVEL, 0, 1);
      const b = matrix[joining.layer[i]!]!;
      let x = joining.x[i]! * b.c - joining.y[i]! * b.s;
      let y = joining.x[i]! * b.s + joining.y[i]! * b.c;
      let size = joining.size[i]!;
      if (t < 1) {
        const a = matrix[leaving.layer[i]!]!;
        const fromX = leaving.x[i]! * a.c - leaving.y[i]! * a.s;
        const fromY = leaving.x[i]! * a.s + leaving.y[i]! * a.c;
        const e = ease(t);
        const arc = Math.sin(Math.PI * t) * 0.2;
        const dx = x - fromX;
        const dy = y - fromY;
        x = fromX + dx * e - dy * arc;
        y = fromY + dy * e + dx * arc;
        size = leaving.size[i]! + (size - leaving.size[i]!) * e + Math.sin(Math.PI * t) * 0.55;
      }
      // Ripples of size keep the dots alive while they hold a formation.
      const ripple = Math.sin(Math.hypot(x, y) * (11 / reach) - wave + phase[i]! * 0.7);
      px[i] = x * wide + w / 2;
      py[i] = y * tall + h / 2;
      pr[i] = Math.max(0, dot * size * (1 + ripple * 0.3));
    }
  };

  const tintAt = (i: number) => {
    const t = clamp((time - start[i]!) / TRAVEL, 0, 1);
    return leaving.tint[i]! + (joining.tint[i]! - leaving.tint[i]!) * t;
  };

  const change = (origin: Point, instant = false) => {
    const { formations, interval } = options();
    const formation = formations[turn % formations.length]!;
    turn += 1;
    untilNext = interval * 60;
    resolve();

    for (let i = 0; i < count; i += 1) {
      const progress = (time - start[i]!) / TRAVEL;
      if (progress <= 0) continue; // Still waiting: it leaves from where it is.
      leaving.tint[i] = tintAt(i);
      if (progress >= 1) {
        leaving.x[i] = joining.x[i]!;
        leaving.y[i] = joining.y[i]!;
        leaving.layer[i] = joining.layer[i]!;
      } else {
        leaving.x[i] = (px[i]! - w / 2) / wide;
        leaving.y[i] = (py[i]! - h / 2) / tall;
        leaving.layer[i] = 0;
      }
      if (progress > 0.5) leaving.faint[i] = joining.faint[i]!;
      leaving.size[i] = progress >= 1 ? joining.size[i]! : pr[i]! / dot;
    }

    for (const i of field) {
      const slot = gridSlot(i);
      const resting = formation !== "grid";
      place(joining, i, { ...slot, size: resting ? 0.62 : slot.size });
      joining.faint[i] = resting ? 1 : 0;
    }
    if (formation === "grid") for (const i of troupe) place(joining, i, gridSlot(i));
    else {
      for (const [i, slot] of pair(troupe, shape(formation, troupe.length))) {
        place(joining, i, slot);
      }
    }

    for (let i = 0; i < count; i += 1) {
      // The short way round the run of colours.
      joining.tint[i] = joining.tint[i]! - Math.round(joining.tint[i]! - leaving.tint[i]!);
      const distance = Math.hypot(px[i]! - origin.x, py[i]! - origin.y) / diagonal;
      start[i] = instant ? time - TRAVEL : time + distance * WAIT + phase[i]! * 7;
    }
  };

  const step = () => {
    const { interval, interactive, formations } = options();
    time += 1;
    if (!interactive) hand.inside = false;
    hand.power += ((hand.inside ? 1 : 0) - hand.power) * 0.1;
    untilNext = Math.min(untilNext - 1, interval * 60);
    if (interval > 0 && formations.length > 1 && untilNext <= 0) {
      const side = turn % 2 === 0 ? 0.5 : 0.16 + phase[turn % count]! * 0.68;
      change({ x: w * side, y: h * (turn % 2 === 0 ? 0.5 : 1 - side) });
    }
  };

  const render = () => {
    const { colors, colorKey, background } = options();
    if (colorKey !== paintedColors) {
      tints = buildTints(colors);
      paintedColors = colorKey;
    }
    if (background !== paintedBackground) {
      const [r, g, b] = parseColor(background, DEFAULT_BACKGROUND);
      // Added light would bleach a pale background.
      glow = 0.5 * clamp(1.6 - (r * 0.3 + g * 0.59 + b * 0.11) / 60, 0, 1);
      paintedBackground = background;
    }
    resolve();

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = DEFAULT_BACKGROUND;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);

    // One path for each colour: thousands of fills of their own would take several times longer.
    heads.fill(-1);
    const drift = time * 0.0007;
    const around = Math.min(w, h) * 0.24;
    for (let i = 0; i < count; i += 1) {
      const turned = tintAt(i) + drift;
      const faint = time - start[i]! > TRAVEL / 2 ? joining.faint[i] : leaving.faint[i];
      const key = Math.floor((turned - Math.floor(turned)) * TINTS) + (faint ? TINTS : 0);
      nexts[i] = heads[key]!;
      heads[key] = i;

      if (hand.power < 0.01) continue;
      const dx = px[i]! - hand.x;
      const dy = py[i]! - hand.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= around || distance === 0) continue;
      const push = ((1 - distance / around) ** 2 * around * 0.55 * hand.power) / distance;
      px[i] = px[i]! + dx * push;
      py[i] = py[i]! + dy * push;
    }
    for (let key = 0; key < heads.length; key += 1) {
      let i = heads[key]!;
      if (i < 0) continue;
      ctx.fillStyle = tints[key % TINTS]!;
      ctx.globalAlpha = key < TINTS ? 1 : 0.42;
      ctx.beginPath();
      while (i >= 0) {
        const r = pr[i]!;
        ctx.moveTo(px[i]! + r, py[i]!);
        ctx.arc(px[i]!, py[i]!, r, 0, TAU);
        i = nexts[i]!;
      }
      ctx.fill();
    }

    // The picture, shrunk and added to itself, gives every dot a soft glow.
    if (glow === 0) return;
    bloom.ctx.globalCompositeOperation = "copy";
    bloom.ctx.drawImage(canvas, 0, 0, bloom.canvas.width, bloom.canvas.height);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = glow;
    ctx.drawImage(bloom.canvas, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  };

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const point = pointer(event);
    hand.x = point.x;
    hand.y = point.y;
    hand.inside = true;
  };
  const onLeave = () => {
    hand.inside = false;
  };
  const onClick = (event: MouseEvent) => {
    const { interactive, motion } = options();
    if (!interactive || motion === "paused") return;
    change(pointer(event as PointerEvent), motion === "reduced");
    if (motion === "reduced") render();
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerdown", onPointer, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });
  canvas.addEventListener("click", onClick, { signal });

  start.fill(-TRAVEL);
  change({ x: w / 2, y: h / 2 }, true);
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** Thousands of coloured dots that run from one formation to the next in a wave: ring, grid, burst, spiral. */
export function StaggerGrid({
  dots = 3000,
  colors = DEFAULT_COLORS,
  background = DEFAULT_BACKGROUND,
  formations = ALL,
  interval = 3.6,
  interactive = true,
  ...rest
}: StaggerGridProps) {
  const repaint = useRef<(() => void) | null>(null);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const count = toInt(dots, 3000, 300, 6000);
  const known = formations.filter((name) => ALL.includes(name));
  const wait = toNumber(interval, 3.6, 0, 60);
  const colorKey = colors.join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new colour redraws a paused scene
  useEffect(() => repaint.current?.(), [colorKey, background]);

  return (
    <CanvasHost
      {...rest}
      setup={setupStagger}
      resetKey={`${count}|${known.join()}`}
      options={{
        dots: count,
        colors: colors.length > 0 ? colors : DEFAULT_COLORS,
        colorKey,
        background,
        formations: known.length > 0 ? known : ALL,
        interval: wait > 0 ? Math.max(wait, MIN_INTERVAL) : 0,
        interactive: Boolean(interactive),
        motion:
          rest.paused || toNumber(rest.speed, 1, 0, 4) === 0
            ? "paused"
            : stopped
              ? "reduced"
              : "moving",
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={400}
      label="Coloured dots moving from one formation to the next"
    />
  );
}
