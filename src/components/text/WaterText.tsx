"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps } from "../core/types";
import { clamp, rand, seededRandom, TAU, toNumber } from "../core/utils";
import { cutPaper, layoutText, type TextLine } from "./WaterTextPaper";

export interface WaterTextProps extends CanvasEffectProps {
  /** The word or words cut out of the paper. Short, heavy words hold the most water. @default "DEEP BLUE" */
  text?: string;
  /** How full the letters are, from 0 (dry) to 1. A new value flows in smoothly. @default 0.6 */
  level?: number;
  /** Height of the waves (0–3). @default 1 */
  waves?: number;
  /** Colour of the water. @default "#0a8fe8" */
  color?: string;
  /** Colour of the paper. @default "#e9eff0" */
  background?: string;
  /** Air bubbles rising through the water. @default true */
  bubbles?: boolean;
  /** Let the pointer stir the water. @default true */
  interactive?: boolean;
}

interface WaterOptions {
  text: string;
  level: number;
  waves: number;
  color: string;
  background: string;
  bubbles: boolean;
  interactive: boolean;
  /** Level the water stands at now; survives a rebuild. */
  filled: RefObject<number | null>;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Bubble {
  x: number;
  y: number;
  radius: number;
  rise: number;
  phase: number;
}

/** The water behind one line of text. Its surface is a row of springs the pointer can push. */
interface Pool {
  line: TextLine;
  left: number;
  right: number;
  heights: Float32Array;
  speeds: Float32Array;
  bubbles: Bubble[];
  phase: number;
  drop: { x: number; y: number; speed: number; wait: number };
}

const SPRING = 0.19;
const PULL = 0.005;
const DAMPING = 0.972;
const DEFAULT_TEXT = "DEEP BLUE";

const setup: CanvasSetup<WaterOptions> = ({
  ctx,
  width,
  height,
  dpr,
  density,
  host,
  still,
  options,
  pointer,
  loop,
}) => {
  const first = options();
  const layout = layoutText(ctx, first.text, width, height);
  const { size } = layout;
  const paper = cutPaper(layout, width, height, dpr, first.background, first.color);
  const random = seededRandom(23);
  const column = Math.max(5, size * 0.07);

  const pools = layout.lines.map((line, index): Pool => {
    const left = line.left - size * 0.12;
    const right = line.left + line.width + size * 0.12;
    const count = Math.ceil((right - left) / column) + 1;
    const amount = Math.round(((right - left) / size) * (3 + 4 * density));
    return {
      line,
      left,
      right,
      heights: new Float32Array(count),
      speeds: new Float32Array(count),
      phase: index * 2.4,
      drop: { x: 0, y: 0, speed: 0, wait: 70 + index * 110 },
      bubbles: Array.from(
        { length: amount },
        (): Bubble => ({
          x: left + random() * (right - left),
          y: line.top + random() * (line.bottom - line.top),
          radius: size * (0.012 + random() ** 2 * 0.042),
          rise: size * (0.0022 + random() * 0.003),
          phase: random() * TAU,
        }),
      ),
    };
  });

  let time = 2;
  // Nothing can flow while the scene stands still, so it opens at the level it was asked for.
  let filled = still ? first.level : (first.filled.current ?? first.level * 0.2);

  /** Mean height of the surface: the level breathes, but an empty or full word stays so. */
  const restOf = ({ line, phase }: Pool) => {
    const room = Math.min(1, Math.min(filled, 1 - filled) * 4);
    const now = filled + Math.sin(time * 0.62 + phase) * 0.055 * room;
    const margin = size * 0.1 * (0.4 + options().waves);
    return line.bottom + margin - now * (line.bottom - line.top + margin * 2);
  };

  const ripple = (pool: Pool, x: number) => {
    const { waves } = options();
    const at = x / size;
    return (
      (Math.sin(at * 3.1 + time * 1.5 + pool.phase) * 0.036 +
        Math.sin(at * 5.3 - time * 1.9 + pool.phase * 2) * 0.016) *
      size *
      waves
    );
  };

  const surfaceAt = (pool: Pool, x: number, rest: number) => {
    const spot = clamp((x - pool.left) / column, 0, pool.heights.length - 1.001);
    const index = Math.floor(spot);
    const here = pool.heights[index] ?? 0;
    const next = pool.heights[index + 1] ?? here;
    const between = (1 - Math.cos((spot - index) * Math.PI)) / 2;
    return rest + ripple(pool, x) + here + (next - here) * between;
  };

  const push = (pool: Pool, x: number, force: number, reach = 2) => {
    const centre = Math.round((x - pool.left) / column);
    for (let i = centre - reach; i <= centre + reach; i += 1) {
      if (i < 0 || i >= pool.speeds.length) continue;
      const near = Math.cos(((i - centre) / (reach + 1)) * (Math.PI / 2));
      pool.speeds[i] = (pool.speeds[i] ?? 0) + force * near;
    }
  };

  const swing = ({ heights, speeds }: Pool) => {
    const last = heights.length - 1;
    for (let i = 0; i <= last; i += 1) {
      const here = heights[i] ?? 0;
      const left = heights[Math.max(0, i - 1)] ?? 0;
      const right = heights[Math.min(last, i + 1)] ?? 0;
      const force = (left + right - here * 2) * SPRING - here * PULL;
      speeds[i] = ((speeds[i] ?? 0) + force) * DAMPING;
    }
    const limit = size * 0.24;
    for (let i = 0; i <= last; i += 1) {
      heights[i] = clamp((heights[i] ?? 0) + (speeds[i] ?? 0), -limit, limit);
    }
  };

  const floatBubbles = (pool: Pool, rest: number) => {
    for (const bubble of pool.bubbles) {
      bubble.y -= bubble.rise;
      bubble.x += Math.sin(time * 2.4 + bubble.phase) * size * 0.0011;
      if (bubble.y - bubble.radius * 0.6 > surfaceAt(pool, bubble.x, rest)) continue;
      // It burst: dimple the surface and start again at the bottom.
      if (bubble.y < pool.line.bottom) push(pool, bubble.x, bubble.radius * 0.09, 1);
      bubble.x = rand(pool.left, pool.right);
      bubble.y = pool.line.bottom + bubble.radius + rand(0, size * 0.5);
    }
  };

  const fallDrop = (pool: Pool, rest: number) => {
    const { drop, line } = pool;
    if (drop.wait > 0) {
      drop.wait -= 1;
      if (drop.wait > 0) return;
      drop.x = line.left + rand(0.06, 0.94) * line.width;
      drop.y = line.top - size * 0.1;
      drop.speed = 0;
    }
    drop.speed += size * 0.0011;
    drop.y += drop.speed;
    if (drop.y < surfaceAt(pool, drop.x, rest)) return;
    push(pool, drop.x, size * 0.02, 1);
    drop.wait = rand(70, 190);
  };

  const trace = (pool: Pool, rest: number, lift: number, mirror: boolean) => {
    const path = new Path2D();
    const gap = column * 0.5;
    for (let x = pool.left; ; x += gap) {
      const at = Math.min(x, pool.right);
      // The far wave runs the other way and is a little slower.
      const y = mirror
        ? rest - lift + ripple(pool, pool.left + pool.right - at + time * size * 0.1) * 1.15
        : surfaceAt(pool, at, rest) + lift;
      if (x === pool.left) path.moveTo(at, y);
      else path.lineTo(at, y);
      if (x >= pool.right) break;
    }
    return path;
  };

  const close = (path: Path2D, pool: Pool) => {
    const shape = new Path2D(path);
    shape.lineTo(pool.right, pool.line.bottom + size * 0.1);
    shape.lineTo(pool.left, pool.line.bottom + size * 0.1);
    shape.closePath();
    return shape;
  };

  const drawPool = (pool: Pool) => {
    const { color, bubbles } = options();
    const { line, left, right } = pool;
    const rest = restOf(pool);
    const deep = line.bottom - rest;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, line.top - size * 0.02, right - left, line.bottom - line.top + size * 0.04);
    ctx.clip();

    const far = trace(pool, rest, size * 0.06, true);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = color;
    ctx.fill(close(far, pool));
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fill(close(far, pool));

    const near = trace(pool, rest, 0, false);
    const body = close(near, pool);
    ctx.fillStyle = color;
    ctx.fill(body);
    const depth = ctx.createLinearGradient(0, rest - size * 0.1, 0, line.bottom);
    depth.addColorStop(0, "rgba(190,248,255,0.55)");
    depth.addColorStop(0.3, "rgba(120,225,255,0.14)");
    depth.addColorStop(0.55, "rgba(2,28,90,0.06)");
    depth.addColorStop(1, "rgba(2,20,84,0.56)");
    ctx.fillStyle = depth;
    ctx.fill(body);

    ctx.save();
    ctx.clip(body);
    ctx.lineCap = "round";
    // Light the waves focus on the way down.
    for (let band = 0; band < 3; band += 1) {
      const y = rest + deep * (0.24 + band * 0.24);
      ctx.beginPath();
      for (let x = left; x <= right + column; x += column) {
        const at = x / size;
        const bend =
          Math.sin(at * (4.4 + band) + time * (0.9 - band * 0.5) + band * 2 + pool.phase) * 0.045 +
          Math.sin(at * 9.1 - time * 1.1 + band) * 0.014;
        ctx.lineTo(x, y + bend * size);
      }
      ctx.strokeStyle = `rgba(214,250,255,${0.2 - band * 0.05})`;
      ctx.lineWidth = size * (0.034 - band * 0.007);
      ctx.stroke();
    }
    if (bubbles) {
      for (const { x, y, radius } of pool.bubbles) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.fill();
        ctx.strokeStyle = "rgba(235,253,255,0.75)";
        ctx.lineWidth = Math.max(0.7, radius * 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x - radius * 0.34, y - radius * 0.36, radius * 0.24, 0, TAU);
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        ctx.fill();
      }
    }
    ctx.restore();

    // The lip of the water: a wide soft band right under a thin bright line.
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = size * 0.05;
    ctx.stroke(trace(pool, rest, size * 0.026, false));
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.lineWidth = Math.max(1, size * 0.016);
    ctx.stroke(near);

    if (pool.drop.wait <= 0) {
      const { x, y } = pool.drop;
      const radius = size * 0.032;
      ctx.beginPath();
      ctx.moveTo(x, y - radius * 2.6);
      ctx.quadraticCurveTo(x + radius * 1.1, y - radius * 0.9, x + radius, y);
      ctx.arc(x, y, radius, 0, Math.PI);
      ctx.quadraticCurveTo(x - radius * 1.1, y - radius * 0.9, x, y - radius * 2.6);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - radius * 0.3, y, radius * 0.28, 0, TAU);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fill();
    }
    ctx.restore();
  };

  const draw = () => {
    ctx.fillStyle = "#dfe7e9";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = first.background;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(10, 84, 122, 0.17)";
    ctx.fillRect(0, 0, width, height);
    for (const pool of pools) drawPool(pool);
    ctx.drawImage(paper, 0, 0, width, height);
  };

  const step = () => {
    const { level, filled: memory } = options();
    time += 1 / 60;
    const flow = clamp((level - filled) * 0.03, -0.009, 0.009);
    filled += flow;
    memory.current = filled;
    for (const pool of pools) {
      const rest = restOf(pool);
      // Water on the move is rougher than water at rest.
      if (Math.abs(flow) > 0.0015 && Math.random() < 0.3) {
        push(pool, rand(pool.left, pool.right), rand(-1, 1) * size * 0.01);
      }
      swing(pool);
      floatBubbles(pool, rest);
      fallDrop(pool, rest);
    }
  };

  let last: { x: number; y: number } | null = null;
  const stir = (event: PointerEvent, strong: boolean) => {
    if (!options().interactive) return;
    const point = pointer(event);
    const moved = last ? Math.hypot(point.x - last.x, point.y - last.y) : 0;
    const down = last ? point.y - last.y : 0;
    last = point;
    for (const pool of pools) {
      if (point.x < pool.left || point.x > pool.right) continue;
      const rest = restOf(pool);
      const gap = Math.abs(point.y - surfaceAt(pool, point.x, rest));
      if (strong && gap < size * 1.1) push(pool, point.x, size * 0.042, 4);
      else if (gap < size * 0.5) {
        const force = clamp(moved, 0, size * 0.5) * 0.07 * (1 - gap / (size * 0.5));
        push(pool, point.x, down < 0 ? -force : force, 2);
      }
      const under = point.y > rest && point.y < pool.line.bottom;
      // Borrowed from the bottom, so the number of bubbles never grows.
      for (let i = 0; under && i < (strong ? 6 : 1); i += 1) {
        if (!strong && moved < size * 0.05) break;
        const bubble = pool.bubbles[Math.floor(Math.random() * pool.bubbles.length)];
        if (!bubble || bubble.y < pool.line.bottom) continue;
        bubble.x = point.x + rand(-0.1, 0.1) * size;
        bubble.y = point.y + rand(-0.05, 0.1) * size;
      }
    }
  };
  const onMove = (event: PointerEvent) => stir(event, false);
  const onDown = (event: PointerEvent) => stir(event, true);
  const onLeave = () => {
    last = null;
  };
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointerleave", onLeave);

  first.repaint.current = () => {
    filled = options().level;
    options().filled.current = filled;
    draw();
  };
  const stop = loop(step, { render: draw });

  return () => {
    stop();
    first.repaint.current = null;
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerdown", onDown);
    host.removeEventListener("pointerleave", onLeave);
  };
};

/** Big letters cut out of thick paper, with waves, bubbles and light moving in the water behind. */
export function WaterText({
  text = DEFAULT_TEXT,
  level = 0.6,
  waves = 1,
  color = "#0a8fe8",
  background = "#e9eff0",
  bubbles = true,
  interactive = true,
  paused,
  respectReducedMotion,
  ...rest
}: WaterTextProps) {
  const repaint = useRef<(() => void) | null>(null);
  const filled = useRef<number | null>(null);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const shown = text.trim() || DEFAULT_TEXT;
  const options: WaterOptions = {
    text: shown,
    level: toNumber(level, 0.6, 0, 1),
    waves: toNumber(waves, 1, 0, 3),
    color,
    background,
    bubbles,
    interactive,
    filled,
    repaint,
  };

  // A paused scene draws no frames, so a changed prop has to ask for one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are the options a frame reads
  useEffect(() => {
    if (stopped) repaint.current?.();
  }, [options.level, options.waves, bubbles]);

  return (
    <CanvasHost
      {...rest}
      paused={paused}
      respectReducedMotion={respectReducedMotion}
      defaultHeight={400}
      label={shown}
      setup={setup}
      options={options}
      resetKey={`${shown}|${color}|${background}`}
      followsPointer={interactive}
    />
  );
}
