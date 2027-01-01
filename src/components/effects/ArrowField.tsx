"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, TAU, toNumber } from "../core/utils";

export type ArrowFieldShape = "arrow" | "needle" | "pin";

export interface ArrowFieldProps extends CanvasEffectProps, InteractiveProps {
  /** Colour of the backdrop. @default "#ffd60a" */
  background?: string;
  /** Colour of the distant arrows and of the magnet. @default "#1d1b2e" */
  color?: string;
  /** Colour of the arrows close to the pointer. @default "#ff3b1f" */
  nearColor?: string;
  /** What the field is made of. @default "arrow" */
  shape?: ArrowFieldShape;
  /** Distance between arrows in a medium-sized box, in pixels (22–90). It scales gently with the box. @default 46 */
  gap?: number;
  /** How far the arrows trail behind, from `0` (at once) to `1` (slow and swinging). @default 0.5 */
  lag?: number;
  /** Shows the disc the arrows point at. @default true */
  marker?: boolean;
}

type Rgb = readonly [number, number, number];

interface FieldOptions {
  background: string;
  color: string;
  nearColor: string;
  shape: ArrowFieldShape;
  gap: number;
  lag: number;
  marker: boolean;
  interactive: boolean;
  /** Moving, held by `paused`, or a still picture because of reduced motion. */
  motion: "moving" | "paused" | "reduced";
  /** Lets a prop change redraw a scene that stands still. */
  repaint: RefObject<(() => void) | null>;
}

interface Arrow {
  x: number;
  y: number;
  angle: number;
  turn: number;
}

interface Look {
  key: string;
  /** Distant to near. */
  ramp: readonly string[];
  /** Tail half of a two-tone needle, distant to near. */
  tail: readonly string[];
  shadow: string;
  halo: HTMLCanvasElement;
}

const DEFAULTS = { background: "#ffd60a", color: "#1d1b2e", nearColor: "#ff3b1f" };
const SHADES = 24;
const MAX_ARROWS = 1200;
/** Steps between two beats of the disc. */
const BEAT = 84;
const WHITE: Rgb = [255, 255, 255];

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  Math.round(from[0] + (to[0] - from[0]) * amount),
  Math.round(from[1] + (to[1] - from[1]) * amount),
  Math.round(from[2] + (to[2] - from[2]) * amount),
];
const rgba = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r},${g},${b},${alpha})`;

const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

function surface(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext("2d") as CanvasRenderingContext2D };
}

/** Any CSS colour as RGB, painted and read back; an invalid one gives the fallback. */
function parseColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1);
  ctx.fillStyle = fallback;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/** Shapes one unit long that point right; the second path is the half in the other colour. */
function shapePaths(shape: ArrowFieldShape): readonly [Path2D, Path2D | null] {
  const body = new Path2D();
  if (shape === "needle") {
    body.moveTo(0.52, 0);
    body.lineTo(0, 0.13);
    body.lineTo(0, -0.13);
    body.closePath();
    const tail = new Path2D();
    tail.moveTo(-0.52, 0);
    tail.lineTo(0, -0.13);
    tail.lineTo(0, 0.13);
    tail.closePath();
    return [body, tail];
  }
  if (shape === "pin") {
    body.arc(0.36, 0, 0.14, 0, TAU);
    const tail = new Path2D();
    tail.moveTo(0.3, 0.05);
    tail.lineTo(-0.52, 0.012);
    tail.lineTo(-0.52, -0.012);
    tail.lineTo(0.3, -0.05);
    tail.closePath();
    return [body, tail];
  }
  body.moveTo(-0.46, -0.075);
  body.lineTo(0.13, -0.085);
  body.lineTo(0.03, -0.29);
  body.lineTo(0.52, 0);
  body.lineTo(0.03, 0.29);
  body.lineTo(0.13, 0.085);
  body.lineTo(-0.46, 0.075);
  body.arc(-0.46, 0, 0.075, Math.PI / 2, -Math.PI / 2);
  body.closePath();
  return [body, null];
}

const setupField: CanvasSetup<FieldOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  scale,
  options,
  pointer,
}) => {
  const short = Math.min(w, h);
  const gap = Math.max(options().gap * clamp(scale, 0.62, 1.5), Math.sqrt((w * h) / MAX_ARROWS));
  const rowGap = gap * 0.9;
  const columns = Math.ceil(w / gap) + 2;
  const rows = Math.ceil(h / rowGap) + 1;
  const left = (w - (columns - 1) * gap) / 2;
  const top = (h - (rows - 1) * rowGap) / 2;
  const reach = clamp(short * 0.52, gap * 2.6, gap * 6.5);
  const disc = gap * 0.62;
  const paths = {
    arrow: shapePaths("arrow"),
    needle: shapePaths("needle"),
    pin: shapePaths("pin"),
  };

  const focus = { x: 0, y: 0 };
  const hand = { x: w / 2, y: h / 2, held: false, rest: 0, weight: 0 };
  let orbit = -1.15;
  let time = 0;
  /** Age of the click's shock wave; arrows turn their backs while it passes. */
  let shock = -1;
  let shockX = 0;
  let shockY = 0;
  let look: Look | undefined;

  const wander = () => ({
    x: w / 2 + Math.cos(orbit) * w * 0.29,
    y: h / 2 + Math.sin(orbit * 2 + 0.5) * h * 0.2 + Math.sin(orbit) * h * 0.06,
  });
  Object.assign(focus, wander());

  const arrows: Arrow[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = left + (column + (row % 2 ? 0.25 : -0.25)) * gap;
      const y = top + row * rowGap;
      arrows.push({ x, y, angle: Math.atan2(focus.y - y, focus.x - x), turn: 0 });
    }
  }

  const buildLook = (key: string): Look => {
    const { background, color, nearColor } = options();
    const back = parseColor(background, DEFAULTS.background);
    const far = parseColor(color, DEFAULTS.color);
    const near = parseColor(nearColor, DEFAULTS.nearColor);
    // White light turns a dark backdrop grey, so that one glows in the near colour.
    const isLight = (back[0] * 0.3 + back[1] * 0.59 + back[2] * 0.11) / 255 > 0.42;
    const lit = isLight ? mix(back, WHITE, 0.62) : mix(back, near, 0.42);
    const { canvas: halo, ctx: paint } = surface(128);
    const fade = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 8; i += 1) {
      fade.addColorStop(i / 8, rgba(lit, (1 - i / 8) ** 1.7));
    }
    paint.fillStyle = fade;
    paint.fillRect(0, 0, 128, 128);
    const shades = Array.from({ length: SHADES + 1 }, (_, i) => i / SHADES);
    return {
      key,
      ramp: shades.map((t) => rgba(mix(far, near, t))),
      tail: shades.map((t) => rgba(mix(mix(back, far, 0.55), far, t))),
      shadow: rgba(mix(back, mix(far, near, 0.55), 0.3)),
      halo,
    };
  };

  const shockAt = (x: number, y: number) => {
    if (shock < 0) return 0;
    const behind = shock * gap * 0.3 - Math.hypot(x - shockX, y - shockY);
    return smoothstep(0, gap * 0.6, behind) * (1 - smoothstep(gap * 2.2, gap * 4.2, behind));
  };

  const step = () => {
    const { interactive, lag } = options();
    time += 1;
    orbit += 0.0125;
    if (!interactive) hand.held = false;
    // The magnet stays a moment where it was left, then drifts back into its orbit.
    hand.rest = hand.held ? 50 : Math.max(0, hand.rest - 1);
    const goal = hand.rest > 0 ? 1 : 0;
    hand.weight += (goal - hand.weight) * (goal ? 0.16 : 0.025);
    const idle = wander();
    const follow = 0.1 + 0.2 * (1 - lag);
    focus.x += (idle.x + (hand.x - idle.x) * hand.weight - focus.x) * follow;
    focus.y += (idle.y + (hand.y - idle.y) * hand.weight - focus.y) * follow;
    if (shock >= 0) {
      shock += 1;
      if (shock * gap * 0.3 > Math.hypot(w, h) + gap * 5) shock = -1;
    }

    const damping = 0.62 + 0.24 * lag;
    for (const arrow of arrows) {
      const dx = focus.x - arrow.x;
      const dy = focus.y - arrow.y;
      const wanted = Math.atan2(dy, dx) + shockAt(arrow.x, arrow.y) * Math.PI;
      const off = wanted - arrow.angle;
      const shortest = off - TAU * Math.round(off / TAU);
      const distance = Math.hypot(dx, dy) / reach;
      const pull = (0.3 - 0.26 * lag) / (1 + distance * lag * 1.3);
      arrow.turn = (arrow.turn + shortest * pull) * damping;
      arrow.angle += arrow.turn;
    }
  };

  const place = (x: number, y: number, angle: number, size: number) => {
    const c = Math.cos(angle) * size * dpr;
    const s = Math.sin(angle) * size * dpr;
    ctx.setTransform(c, s, -s, c, x * dpr, y * dpr);
  };

  const render = () => {
    const { background, color, nearColor, shape, marker } = options();
    const key = `${background}|${color}|${nearColor}`;
    if (look?.key !== key) look = buildLook(key);
    const { ramp, tail, shadow, halo } = look;
    const [head, rear] = paths[shape];
    // The slim shapes need some length to carry as much weight as the arrow.
    const bulk = shape === "arrow" ? 1 : 1.22;
    const clear = marker ? disc * 1.9 : gap * 0.55;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = DEFAULTS.background;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    const glow = reach * 1.9;
    ctx.drawImage(halo, focus.x - glow, focus.y - glow, glow * 2, glow * 2);

    const beat = (time % BEAT) / BEAT;

    for (const arrow of arrows) {
      const dx = arrow.x - focus.x;
      const dy = arrow.y - focus.y;
      const distance = Math.hypot(dx, dy) || 0.001;
      const near = Math.exp(-((distance / reach) ** 2));
      // Arrows step aside for the disc, so they ring it instead of hiding under it.
      const pushed = Math.cbrt(distance ** 3 + clear ** 3);
      const push = pushed / distance - 1;
      // That squeezes the rings together; each arrow shrinks to the length that is left for it.
      const squeeze = (distance / pushed) ** 2;
      const room = Math.min(1, squeeze * 1.35) * smoothstep(0.24, 0.42, squeeze);
      if (room < 0.05) continue;
      const x = arrow.x + dx * push;
      const y = arrow.y + dy * push;
      const wave = shockAt(arrow.x, arrow.y);
      // Every beat of the disc runs out through the field as a faint swell.
      const ripple = (0.5 + 0.5 * Math.cos((distance / (gap * 4.5) - beat) * TAU)) ** 3;
      const size =
        gap * bulk * (0.5 + 0.1 * ripple * (1 - near) + 0.36 * near + 0.16 * wave) * room;
      const lift = gap * (0.035 + 0.075 * near + 0.05 * wave);
      const tone = Math.round(smoothstep(0.3, 0.62, near + wave * 0.5) * SHADES);

      ctx.fillStyle = shadow;
      place(x + lift * 0.6, y + lift, arrow.angle, size);
      ctx.fill(head);
      if (rear) ctx.fill(rear);
      place(x, y, arrow.angle, size);
      if (rear) {
        ctx.fillStyle = tail[tone]!;
        ctx.fill(rear);
      }
      ctx.fillStyle = ramp[tone]!;
      ctx.fill(head);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!marker) return;
    const circle = (radius: number, x = focus.x, y = focus.y) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
    };
    ctx.globalAlpha = (1 - beat) ** 2 * 0.55;
    ctx.strokeStyle = ramp[SHADES]!;
    ctx.lineWidth = gap * 0.05;
    circle(disc * (1 + beat * 0.85));
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = shadow;
    circle(disc, focus.x + gap * 0.07, focus.y + gap * 0.13);
    ctx.fill();
    ctx.fillStyle = ramp[0]!;
    circle(disc);
    ctx.fill();
    ctx.fillStyle = ramp[SHADES]!;
    circle(disc * (0.44 + 0.05 * Math.sin(beat * TAU)));
    ctx.fill();
  };

  const lookAt = (event: PointerEvent | MouseEvent) => {
    const point = pointer(event as PointerEvent);
    hand.x = point.x;
    hand.y = point.y;
  };
  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    lookAt(event);
    hand.held = true;
  };
  const onLeave = () => {
    hand.held = false;
  };
  const onClick = (event: MouseEvent) => {
    const { interactive, motion } = options();
    if (!interactive || motion === "paused") return;
    lookAt(event);
    if (motion === "moving") {
      shock = 0;
      shockX = hand.x;
      shockY = hand.y;
      return;
    }
    // Reduced motion: the field turns to the tapped point at once, as a still picture.
    focus.x = hand.x;
    focus.y = hand.y;
    for (const arrow of arrows) {
      arrow.angle = Math.atan2(focus.y - arrow.y, focus.x - arrow.x);
      arrow.turn = 0;
    }
    render();
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerdown", onPointer, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });
  canvas.addEventListener("click", onClick, { signal });

  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: 20 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

const SHAPES: readonly ArrowFieldShape[] = ["arrow", "needle", "pin"];

/** A field of little arrows on a bold backdrop that all turn to the pointer, a beat behind it. */
export function ArrowField({
  background = DEFAULTS.background,
  color = DEFAULTS.color,
  nearColor = DEFAULTS.nearColor,
  shape = "arrow",
  gap = 46,
  lag = 0.5,
  marker = true,
  interactive = true,
  ...rest
}: ArrowFieldProps) {
  const repaint = useRef<(() => void) | null>(null);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const spacing = toNumber(gap, 46, 22, 90);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new look redraws a paused scene
  useEffect(() => repaint.current?.(), [background, color, nearColor, shape, marker]);

  return (
    <CanvasHost
      {...rest}
      setup={setupField}
      resetKey={String(spacing)}
      options={{
        background,
        color,
        nearColor,
        shape: SHAPES.includes(shape) ? shape : "arrow",
        gap: spacing,
        lag: toNumber(lag, 0.5, 0, 1),
        marker: Boolean(marker),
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
      defaultHeight={360}
      label="Field of arrows pointing at a moving disc"
    />
  );
}
