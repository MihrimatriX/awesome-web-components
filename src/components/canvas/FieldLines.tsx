"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, TAU, toNumber } from "../core/utils";

export type FieldLinesMode = "repel" | "attract";

export interface FieldLinesProps extends CanvasEffectProps, InteractiveProps {
  /** `"repel"` parts the lines round the pointer, `"attract"` pinches them together at it. @default "repel" */
  mode?: FieldLinesMode;
  /** Colour of the lines. @default "#1f3350" */
  color?: string;
  /** Colour of the two poles and of the lines bending round them. @default "#ea4b25" */
  accent?: string;
  /** Background: dark lines on paper, or light lines on a dark colour. @default "#f3ecdd" */
  background?: string;
  /** Distance between lines in a medium-sized box, in pixels (6–40). @default 12 */
  gap?: number;
  /** Radius of the pole under the pointer in a medium-sized box, in pixels (20–200). @default 74 */
  radius?: number;
  /** Direction the lines run in, in degrees (-90–90); `0` is level. @default -16 */
  angle?: number;
}

interface FieldOptions {
  mode: FieldLinesMode;
  color: string;
  accent: string;
  background: string;
  gap: number;
  radius: number;
  angle: number;
  interactive: boolean;
  /** Lets a prop change redraw a paused scene; `settle` first moves the lines to their new place. */
  repaint: RefObject<((settle?: boolean) => void) | null>;
}

interface Pole {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radius on top of a spring, so a press makes it jump. */
  size: number;
  growth: number;
  share: number;
  /** Side each line passes on: it stays there until the pole has pushed well through it. */
  sides: Int8Array;
}

const DEFAULTS = { color: "#1f3350", accent: "#ea4b25", background: "#f3ecdd" };
const MAX_POINTS = 11000;
/** Every fifth line is heavier, like the index contours of a map. */
const INDEX_EVERY = 5;
/** Steps without a pointer before the pole wanders off by itself again. */
const IDLE_AFTER = 50;
/** Steps the effect of a tap stays after the finger has left. */
const TAP_STEPS = 75;
/** Steps in which the springs come to rest. */
const SETTLE_STEPS = 45;
const RINGS = [0.7, 0.48, 0.28];

/** The colour as given, or the fallback where the browser cannot read it. */
function readColor(color: string, fallback: string): string {
  return CSS.supports("color", color) ? color : fallback;
}

/**
 * Where a line that started at `start` runs when it passes a pole at the distance `along`. Above
 * the pole it is the streamline round a disc (y − r² / y = start). The disc shrinks softly to
 * both sides: real streamlines meet it head-on there and would put a hook in the line.
 */
function streamline(along: number, start: number, radius: number): number {
  const q = along / radius;
  const clear = radius * Math.exp(-0.33 * q * q - 0.1 * q ** 4);
  return start / 2 + Math.sqrt((start * start) / 4 + clear * clear);
}

const setupField: CanvasSetup<FieldOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  scale,
  options,
  pointer,
}) => {
  // The lines live in a frame of their own, turned about the middle of the box.
  const turn = (options().angle * Math.PI) / 180;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const size = clamp(scale, 0.62, 1.5);
  const halfW = (w * Math.abs(cos) + h * Math.abs(sin)) / 2 + 20;
  const halfH = (w * Math.abs(sin) + h * Math.abs(cos)) / 2;
  const spacing = 8.5 * size;
  const gap = Math.max(options().gap * size, (4 * halfW * halfH) / (spacing * MAX_POINTS));
  const columns = Math.ceil((halfW * 2) / spacing) + 1;
  const lines = Math.ceil((halfH * 2) / gap) + 9;
  const count = columns * lines;

  const rest = new Float32Array(count);
  const offset = new Float32Array(count);
  const speed = new Float32Array(count);

  const createPole = (share: number): Pole => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 1,
    growth: 0,
    share,
    sides: new Int8Array(lines),
  });
  const main = createPole(1);
  const companion = createPole(0.5);

  let time = 0;
  let idleFor = IDLE_AFTER;
  const hand = { x: 0, y: 0, inside: false, linger: 0 };

  const lineX = (column: number) => column * spacing - halfW;
  const poleRadius = (pole: Pole) =>
    // A flat or narrow box keeps enough lines outside the pole.
    Math.min(options().radius * size, Math.min(w, h) * 0.22) * pole.share * pole.size;

  const toField = (x: number, y: number) => ({
    x: (x - w / 2) * cos + (y - h / 2) * sin,
    y: (y - h / 2) * cos - (x - w / 2) * sin,
  });

  const toBox = (x: number, y: number) => ({
    x: x * cos - y * sin + w / 2,
    y: x * sin + y * cos + h / 2,
  });

  const wander = (side: number) => {
    const t = time * 0.005 - 0.35;
    return toField(
      w * (0.5 + side * (0.27 * Math.cos(t) + 0.05 * Math.sin(t * 2.3))),
      h * (0.5 + side * 0.24 * Math.sin(t * 1.7 + 0.4)),
    );
  };

  const follow = (pole: Pole, x: number, y: number, pull: number) => {
    pole.vx = (pole.vx + (x - pole.x) * pull) * 0.78;
    pole.vy = (pole.vy + (y - pole.y) * pull) * 0.78;
    pole.x += pole.vx;
    pole.y += pole.vy;
    pole.growth = (pole.growth + (1 - pole.size) * 0.07) * 0.86;
    pole.size = clamp(pole.size + pole.growth, 0.3, 1.9);
  };

  /** The calm lay of the land: slow swells that crowd the lines here and spread them there. */
  const relax = () => {
    const t = time * 0.006;
    const swell = gap * 1.15;
    const fx = 1 / (150 * size);
    for (let line = 0; line < lines; line += 1) {
      const y = (line - (lines - 1) / 2) * gap;
      const a = y * fx * 1.35 + t;
      const b = y * fx * 2.1 - t * 1.4;
      const c = y * fx * 0.7 + t * 0.8;
      for (let column = 0; column < columns; column += 1) {
        const x = lineX(column) * fx;
        rest[line * columns + column] =
          y +
          swell *
            (Math.sin(x * 0.9 + a) * 1.5 +
              Math.sin(x * 1.9 + b) * 0.55 +
              Math.sin(x * 0.45 - c) * 1.3);
      }
    }
  };

  /**
   * How far a pole moves a point that would be at `y`, at right angles to the lines. A line that
   * is parted keeps one measure all along, `start`: how far from the pole it would pass.
   */
  const pushFrom = (
    pole: Pole,
    side: number,
    x: number,
    y: number,
    start: number,
    radius: number,
  ) => {
    const dx = x - pole.x;
    const dy = side === 0 ? y - pole.y : start;
    const far = (dx * dx + dy * dy) / (radius * radius);
    if (far > 30) return 0;
    if (side === 0) return -dy * 0.94 * Math.exp(-far * 0.55);
    return (side * streamline(dx, dy * side, radius) - dy) * Math.exp(-far * 0.09);
  };

  /** A pole passes through a line only after it has pushed it aside for a while. */
  const pickSide = (pole: Pole, line: number, dy: number, radius: number) => {
    const side = pole.sides[line]!;
    if (side === 0 || dy * side < -radius * 0.14) pole.sides[line] = dy < 0 ? -1 : 1;
  };

  const step = () => {
    const { mode, interactive } = options();
    const repel = mode === "repel";
    time += 1;
    if (hand.linger > 0) {
      hand.linger -= 1;
      if (hand.linger === 0) hand.inside = false;
    }
    if (!interactive) hand.inside = false;
    idleFor = hand.inside ? 0 : idleFor + 1;

    if (hand.inside) follow(main, hand.x, hand.y, 0.05);
    else if (idleFor > IDLE_AFTER) {
      const path = wander(-1);
      follow(main, path.x, path.y, 0.004 + 0.02 * clamp((idleFor - IDLE_AFTER) / 200, 0, 1));
    } else follow(main, main.x, main.y, 0);

    const path = wander(1);
    const apart = Math.hypot(path.x - main.x, path.y - main.y) || 1;
    const room = (poleRadius(main) + poleRadius(companion)) * 1.9;
    // The small pole gives way when the large one comes near.
    const shove = Math.max(0, room - apart) / apart;
    const away = toBox(path.x + (path.x - main.x) * shove, path.y + (path.y - main.y) * shove);
    const goal = toField(clamp(away.x, w * 0.08, w * 0.92), clamp(away.y, h * 0.14, h * 0.86));
    follow(companion, goal.x, goal.y, 0.02);

    relax();

    const mainRadius = poleRadius(main);
    const smallRadius = poleRadius(companion);
    const columnAt = (x: number) => clamp(Math.round((x + halfW) / spacing), 0, columns - 1);
    const mainColumn = columnAt(main.x);
    const smallColumn = columnAt(companion.x);
    for (let line = 0; line < lines; line += 1) {
      const start = line * columns;
      let small = 0;
      let large = 0;
      let nearSmall = 0;
      let nearLarge = 0;
      if (repel) {
        nearLarge = rest[start + mainColumn]! - main.y;
        pickSide(main, line, nearLarge, mainRadius);
        large = main.sides[line]!;
        const y = rest[start + smallColumn]!;
        nearSmall =
          y + pushFrom(main, large, lineX(smallColumn), y, nearLarge, mainRadius) - companion.y;
        pickSide(companion, line, nearSmall, smallRadius);
        small = companion.sides[line]!;
      }

      let previous = offset[start]!;
      for (let column = 0; column < columns; column += 1) {
        const i = start + column;
        const x = lineX(column);
        // One after the other: the second pole parts the lines where the first has put them.
        const first = pushFrom(main, large, x, rest[i]!, nearLarge, mainRadius);
        const target =
          first + pushFrom(companion, small, x, rest[i]! + first, nearSmall, smallRadius);
        const own = offset[i]!;
        const next = column + 1 < columns ? offset[i + 1]! : own;
        // A string: pulled to its place, and tied to the points beside it.
        speed[i] = (speed[i]! + (target - own) * 0.17 + (previous + next - own * 2) * 0.06) * 0.73;
        previous = own;
        offset[i] = own + speed[i]!;
      }
    }

    // Plucked lines nudge their neighbours instead of swinging through them.
    const least = gap * 0.16;
    for (let i = columns; i < count; i += 1) {
      const above = i - columns;
      const overlap = least - (rest[i]! + offset[i]! - rest[above]! - offset[above]!);
      if (overlap <= 0) continue;
      offset[i] = offset[i]! + overlap * 0.45;
      offset[above] = offset[above]! - overlap * 0.45;
    }
  };

  const trace = (line: number, from: number, to: number) => {
    const start = line * columns;
    let x = lineX(from);
    let y = rest[start + from]! + offset[start + from]!;
    ctx.moveTo(x, y);
    for (let column = from + 1; column <= to; column += 1) {
      const nextX = lineX(column);
      const nextY = rest[start + column]! + offset[start + column]!;
      ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
      x = nextX;
      y = nextY;
    }
    ctx.lineTo(x, y);
  };

  const strokeLines = (index: boolean, from = 0, to = columns - 1, top = 0, bottom = lines) => {
    ctx.beginPath();
    for (let line = top; line < bottom; line += 1) {
      if ((line % INDEX_EVERY === 2) === index) trace(line, from, to);
    }
    ctx.lineWidth = (index ? 1.9 : 0.95) * clamp(size, 0.8, 1.3);
    ctx.stroke();
  };

  const drawPole = (pole: Pole, accent: string, paper: string) => {
    const radius = poleRadius(pole);
    const reach = radius * 2.7;

    const glow = ctx.createRadialGradient(pole.x, pole.y, radius * 0.9, pole.x, pole.y, reach);
    glow.addColorStop(0, accent);
    glow.addColorStop(1, "transparent");
    ctx.strokeStyle = glow;
    const from = Math.floor((pole.x - reach + halfW) / spacing);
    const to = Math.ceil((pole.x + reach + halfW) / spacing);
    const middle = pole.y / gap + (lines - 1) / 2;
    const near = reach / gap + 5;
    const area = [
      clamp(from, 0, columns - 1),
      clamp(to, 0, columns - 1),
      clamp(Math.floor(middle - near), 0, lines),
      clamp(Math.ceil(middle + near), 0, lines),
    ] as const;
    strokeLines(false, ...area);
    strokeLines(true, ...area);

    ctx.strokeStyle = accent;
    ctx.fillStyle = accent;
    const attract = options().mode === "attract";
    if (!attract) {
      // The contours of a summit inside the gap; its tip leans back while it travels.
      RINGS.forEach((ring, k) => {
        const lean = (1 - ring) * 2.6;
        ctx.beginPath();
        for (let s = 0; s <= 48; s += 1) {
          const angle = (s / 48) * TAU;
          const wobble =
            1 +
            0.045 * Math.sin(angle * 3 + time * 0.021 + k * 0.7) +
            0.035 * Math.sin(angle * 2 - time * 0.016 + k);
          ctx.lineTo(
            pole.x -
              clamp(pole.vx * lean, -radius * 0.22, radius * 0.22) * (1 - ring * 0.4) +
              Math.cos(angle) * radius * ring * wobble,
            pole.y -
              clamp(pole.vy * lean, -radius * 0.22, radius * 0.22) * (1 - ring * 0.4) +
              Math.sin(angle) * radius * ring * wobble,
          );
        }
        ctx.closePath();
        if (k === 0) {
          // A line on its way to the other side slips under the summit, not across it.
          ctx.fillStyle = paper;
          ctx.fill();
          ctx.fillStyle = accent;
        }
        ctx.globalAlpha = 0.5 + k * 0.22;
        ctx.lineWidth = 1.1 * clamp(size, 0.8, 1.3);
        ctx.stroke();
      });
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(
      pole.x - (attract ? 0 : clamp(pole.vx * 2.6, -radius * 0.22, radius * 0.22)),
      pole.y - (attract ? 0 : clamp(pole.vy * 2.6, -radius * 0.22, radius * 0.22)),
      Math.max(2, radius * (attract ? 0.07 : 0.1)),
      0,
      TAU,
    );
    ctx.fill();
  };

  const render = () => {
    const { color, accent, background } = options();
    const paper = readColor(background, DEFAULTS.background);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(turn);
    ctx.lineJoin = "round";
    ctx.strokeStyle = readColor(color, DEFAULTS.color);
    ctx.globalAlpha = 0.62;
    strokeLines(false);
    ctx.globalAlpha = 0.9;
    strokeLines(true);
    ctx.globalAlpha = 1;
    const pole = readColor(accent, DEFAULTS.accent);
    drawPole(companion, pole, paper);
    drawPole(main, pole, paper);
    ctx.restore();
  };

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const point = pointer(event);
    const field = toField(point.x, point.y);
    hand.x = field.x;
    hand.y = field.y;
    hand.inside = true;
    hand.linger = 0;
    if (event.type === "pointerdown") main.growth += 0.13;
  };
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch" && hand.inside) hand.linger = TAP_STEPS;
    else hand.inside = false;
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerdown", onPointer, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  Object.assign(main, wander(-1));
  Object.assign(companion, wander(1));
  idleFor = IDLE_AFTER + 200;
  const { repaint } = options();
  repaint.current = (settle) => {
    if (settle) for (let k = 0; k < SETTLE_STEPS; k += 1) step();
    render();
  };
  const stop = loop(step, { render, warmup: 70 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** Fine flowing lines, like the contours of a map, that bend round the pointer and spring back. */
export function FieldLines({
  mode = "repel",
  color = DEFAULTS.color,
  accent = DEFAULTS.accent,
  background = DEFAULTS.background,
  gap = 12,
  radius = 74,
  angle = -16,
  interactive = true,
  ...rest
}: FieldLinesProps) {
  const repaint = useRef<((settle?: boolean) => void) | null>(null);
  const spacing = toNumber(gap, 12, 6, 40);
  const direction = toNumber(angle, -16, -90, 90);
  const size = toNumber(radius, 74, 20, 200);
  const shape = mode === "attract" ? "attract" : "repel";
  const still =
    useMotionPaused(rest.paused, rest.respectReducedMotion) || toNumber(rest.speed, 1, 0, 4) === 0;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new colour redraws a paused scene
  useEffect(() => repaint.current?.(), [color, accent, background]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: lines at rest follow a new shape at once
  useEffect(() => {
    if (still) repaint.current?.(true);
  }, [shape, size]);

  return (
    <CanvasHost
      {...rest}
      setup={setupField}
      resetKey={`${spacing}|${direction}`}
      options={{
        mode: shape,
        color,
        accent,
        background,
        gap: spacing,
        radius: size,
        angle: direction,
        interactive: Boolean(interactive),
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={360}
      label="Flowing lines bending round two moving poles"
    />
  );
}
