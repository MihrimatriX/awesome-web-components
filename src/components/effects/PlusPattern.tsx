"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, type Point, rand, toNumber } from "../core/utils";

export type PlusPatternMark = "plus" | "bar" | "mixed";

export interface PlusPatternProps extends CanvasEffectProps, InteractiveProps {
  /** Colours of the marks (1–6). Every wave moves each mark on to the next one. */
  colors?: readonly string[];
  /** Colour behind the marks. @default "#121016" */
  background?: string;
  /** Plus signs, single bars, or both like a chessboard. @default "plus" */
  mark?: PlusPatternMark;
  /** Distance between marks in a medium-sized box, in pixels (16–90). It scales gently with the box. @default 22 */
  gap?: number;
  /** Thickness of the bars, relative to the gap (0.06–0.34). @default 0.2 */
  thickness?: number;
  /** Seconds between the automatic waves (0.8 or more); `0` leaves them to clicks and taps. @default 2.6 */
  interval?: number;
}

interface PatternOptions {
  colors: readonly string[];
  background: string;
  mark: PlusPatternMark;
  gap: number;
  thickness: number;
  interval: number;
  interactive: boolean;
  speed: number;
  /** Moving, held by `paused`, or a still picture because of reduced motion. */
  motion: "moving" | "paused" | "reduced";
  /** Lets a prop change redraw a scene that stands still. */
  repaint: RefObject<(() => void) | null>;
}

interface Wave {
  age: number;
  /** Steps until the wave reaches each mark. */
  delays: Float32Array;
  end: number;
}

const DEFAULT_COLORS = ["#ff4b2b", "#fff1dc", "#3d6bff"] as const;
const MARKS: readonly PlusPatternMark[] = ["plus", "bar", "mixed"];
const MAX_MARKS = 1400;
/** Marks drawn in one go. */
const BATCH = 24;
const MAX_WAVES = 8;
/** Shortest time between automatic waves, in seconds. */
const MIN_INTERVAL = 0.8;
const EIGHTH = Math.PI / 4;
/** Steps one mark takes to turn. */
const TURN = 40;

/** Turns past the mark and settles back. */
function swing(t: number): number {
  if (t >= 1) return 1;
  const back = t - 1;
  return 1 + 2.5 * back ** 3 + 1.5 * back ** 2;
}

const setupPattern: CanvasSetup<PatternOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  scale,
  options,
  pointer,
}) => {
  const wanted = Math.max(options().gap * clamp(scale, 0.66, 1.6), Math.sqrt((w * h) / MAX_MARKS));
  // Half a gap of margin on each side, so no mark is cut by the edge.
  const columns = Math.max(1, Math.round(w / wanted));
  const rows = Math.max(1, Math.round(h / wanted));
  const gapX = w / columns;
  const gapY = h / rows;
  const gap = Math.min(gapX, gapY);
  const count = columns * rows;
  const diagonal = Math.hypot(w, h);

  /** Finished turns; decides both the angle and the colour. */
  const turns = new Int32Array(count);
  /** Progress of the current turn in steps; `TURN` or more means at rest. */
  const progress = new Float32Array(count).fill(TURN);
  const waves: Wave[] = [];
  const hand = { x: w / 2, y: h / 2, targetX: w / 2, targetY: h / 2, power: 0, target: 0 };
  let time = 0;
  let untilNext = 0;
  let kind = 0;

  const atX = (i: number) => ((i % columns) + 0.5) * gapX;
  const atY = (i: number) => (Math.floor(i / columns) + 0.5) * gapY;

  /** Concentric bands of colour around a point: the poster every picture starts from. */
  const compose = (origin: Point) => {
    const band = Math.max(gap * 2.5, Math.min(w, h) * 0.24);
    for (let i = 0; i < count; i += 1) {
      turns[i] = Math.floor(Math.hypot(atX(i) - origin.x, atY(i) - origin.y) / band);
      progress[i] = TURN;
    }
  };

  const startWave = (origin: Point, shape: "ring" | "sweep" = "ring", age = 0) => {
    const delays = new Float32Array(count);
    const pace = Math.max(diagonal / 150, Math.min(w, h) / 90);
    const angle = rand(0, Math.PI * 2);
    let last = 0;
    for (let i = 0; i < count; i += 1) {
      const dx = atX(i) - origin.x;
      const dy = atY(i) - origin.y;
      const distance =
        shape === "ring"
          ? Math.hypot(dx, dy)
          : (Math.cos(angle) * (atX(i) - w / 2) +
              Math.sin(angle) * (atY(i) - h / 2) +
              diagonal / 2) *
            0.9;
      delays[i] = distance / pace;
      last = Math.max(last, delays[i]!);
    }
    if (waves.length >= MAX_WAVES) waves.shift();
    waves.push({ age: age - 1, delays, end: last + 1 });
  };

  const advance = (amount: number) => {
    for (let i = 0; i < count; i += 1) {
      if (progress[i]! < TURN) progress[i]! += amount;
    }
    for (let n = waves.length - 1; n >= 0; n -= 1) {
      const wave = waves[n]!;
      const before = wave.age;
      wave.age += amount;
      for (let i = 0; i < count; i += 1) {
        const delay = wave.delays[i]!;
        if (delay > before && delay <= wave.age) {
          turns[i]! += 1;
          progress[i] = wave.age - delay;
        }
      }
      if (wave.age > wave.end) waves.splice(n, 1);
    }
  };

  const step = () => {
    const { speed, interval, interactive } = options();
    time += speed;
    advance(speed);
    untilNext = Math.min(untilNext - speed, interval * 60);
    if (interval > 0 && untilNext <= 0) {
      untilNext = interval * 60;
      kind += 1;
      startWave(
        { x: w * rand(0.1, 0.9), y: h * rand(0.1, 0.9) },
        kind % 3 === 2 ? "sweep" : "ring",
      );
    }
    if (!interactive) hand.target = 0;
    hand.x += (hand.targetX - hand.x) * 0.22;
    hand.y += (hand.targetY - hand.y) * 0.22;
    hand.power += (hand.target - hand.power) * 0.1;
  };

  const bar = (
    path: Path2D,
    x: number,
    y: number,
    c: number,
    s: number,
    half: number,
    t: number,
  ) => {
    const ax = c * half;
    const ay = s * half;
    const bx = -s * t;
    const by = c * t;
    path.moveTo(x - ax - bx, y - ay - by);
    path.lineTo(x + ax - bx, y + ay - by);
    path.lineTo(x + ax + bx, y + ay + by);
    path.lineTo(x - ax + bx, y - ay + by);
    path.closePath();
  };

  const render = () => {
    const { colors, background, mark, thickness } = options();
    ctx.fillStyle = "#121016";
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);

    const layers = colors.map(() => new Path2D());
    const pending = colors.map(() => 0);
    // One path per colour for the whole field takes the browser far longer than many small ones.
    const flush = (index: number) => {
      ctx.fillStyle = DEFAULT_COLORS[index % DEFAULT_COLORS.length]!;
      ctx.fillStyle = colors[index]!;
      ctx.fill(layers[index]!);
      layers[index] = new Path2D();
      pending[index] = 0;
    };
    const lens = Math.min(Math.min(w, h) * 0.34, gap * 4.5);
    for (let i = 0; i < count; i += 1) {
      const x = atX(i);
      const y = atY(i);
      const turning = clamp(progress[i]! / TURN, 0, 1);
      const column = i % columns;
      const row = Math.floor(i / columns);
      const single = mark === "bar" || (mark === "mixed" && (column + row) % 2 === 1);

      let reach = 0;
      if (hand.power > 0.01) {
        const dx = x - hand.x;
        const dy = y - hand.y;
        reach = hand.power * Math.exp(-((dx * dx + dy * dy) / (lens * lens)) * 1.6);
      }
      // A slow swell across the field, like halftone dots of uneven size.
      const swell =
        Math.sin(x * 0.0085 * (28 / gap) + time * 0.011) *
        Math.cos(y * 0.011 * (28 / gap) - time * 0.008);
      const pop = Math.sin(Math.PI * Math.min(1, turning * 1.25)) ** 2;
      const size = 0.37 + 0.05 * swell + 0.15 * pop + 0.1 * reach;
      const half = gap * Math.min(0.56, size);
      // A lone bar carries half the ink of a plus, so it is drawn heavier.
      const weight = single ? 1.45 : 1;
      const t = (gap * thickness * weight * (0.9 + 0.14 * swell + 0.35 * pop + 0.25 * reach)) / 2;

      // A plus becomes an x after one turn of 45 degrees; a bar needs 90 to look different.
      const step = single ? EIGHTH * 2 : EIGHTH;
      const base = single ? (column % 2 ? EIGHTH * 2 : 0) + EIGHTH : 0;
      const angle = base + step * (turns[i]! - 1 + swing(turning)) + reach * EIGHTH;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const painted = turns[i]! - (turning < 0.28 ? 1 : 0);
      const index = ((painted % layers.length) + layers.length) % layers.length;
      bar(layers[index]!, x, y, c, s, half, t);
      if (!single) bar(layers[index]!, x, y, -s, c, half, t);
      pending[index]! += 1;
      if (pending[index]! >= BATCH) flush(index);
    }
    for (let index = 0; index < layers.length; index += 1) flush(index);
  };

  const onClick = (event: MouseEvent) => {
    const { interactive, motion, interval } = options();
    if (!interactive || motion === "paused") return;
    const point = pointer(event as PointerEvent);
    if (motion === "moving") {
      startWave(point);
      untilNext = Math.max(untilNext, interval * 60);
      return;
    }
    // Reduced motion: the bands of colour settle around the tapped point, without a wave.
    compose(point);
    render();
  };
  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const point = pointer(event);
    if (hand.power < 0.05) {
      hand.x = point.x;
      hand.y = point.y;
    }
    hand.targetX = point.x;
    hand.targetY = point.y;
    hand.target = 1;
  };
  const onLeave = () => {
    hand.target = 0;
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("click", onClick, { signal });
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  // The first picture already has a wave on its way.
  const centre = { x: w * 0.36, y: h * 0.52 };
  compose(centre);
  startWave(centre);
  advance(56);
  untilNext = options().interval * 60 * 0.6;
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, nativeSpeed: true });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** A dense poster pattern of plus signs that turn from + to x and change colour in waves. */
export function PlusPattern({
  colors = DEFAULT_COLORS,
  background = "#121016",
  mark = "plus",
  gap = 22,
  thickness = 0.2,
  interval = 2.6,
  interactive = true,
  speed,
  ...rest
}: PlusPatternProps) {
  const repaint = useRef<(() => void) | null>(null);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const list = colors.length > 0 ? colors.slice(0, 6) : DEFAULT_COLORS;
  const spacing = toNumber(gap, 22, 16, 90);
  const wait = toNumber(interval, 2.6, 0, 60);
  const rate = toNumber(speed, 1, 0, 4);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new look redraws a paused scene
  useEffect(() => repaint.current?.(), [list.join("|"), background, mark, thickness]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupPattern}
      resetKey={String(spacing)}
      options={{
        colors: list,
        background,
        mark: MARKS.includes(mark) ? mark : "plus",
        gap: spacing,
        thickness: toNumber(thickness, 0.2, 0.06, 0.34),
        interval: wait > 0 ? Math.max(wait, MIN_INTERVAL) : 0,
        interactive: Boolean(interactive),
        speed: rate,
        motion: rest.paused || rate === 0 ? "paused" : stopped ? "reduced" : "moving",
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={360}
      label="Pattern of plus signs turning in waves"
    />
  );
}
