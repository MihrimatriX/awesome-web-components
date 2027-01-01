"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { rand, TAU, toNumber } from "../core/utils";
import {
  createGlowSprite,
  createPieceSprite,
  DEFAULT_COLOR,
  type SolidShape,
  SPRITE,
  SPRITE_RADIUS,
} from "./StarTrailSprites";

export type StarTrailShape = "star" | "heart" | "spark" | "flower" | "mix";

export interface StarTrailProps extends Omit<CanvasEffectProps, "color">, InteractiveProps {
  /** What the pointer sheds. `"mix"` uses every shape. @default "star" */
  shape?: StarTrailShape;
  /** Any CSS colour, or several to mix. Lighter and deeper tones are derived from it. @default "#22e06b" */
  color?: string | string[];
  /** Size multiplier of the pieces. @default 1 */
  size?: number;
  /** Multiplier for how many pieces fall. @default 1 */
  amount?: number;
  /** How fast they fall: 0 floats, a negative value rises. @default 1 */
  gravity?: number;
  /** Background colour. @default "#06090a" */
  background?: string;
}

interface StarOptions {
  shape: StarTrailShape;
  colors: string[];
  size: number;
  amount: number;
  gravity: number;
  interactive: boolean;
  background: string;
  /** Paused or reduced motion: input is ignored, so the still picture stays whole. */
  still: boolean;
  /** Filled in by the scene, so a still component can show changed props. */
  repaint: RefObject<(() => void) | null>;
}

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  /** Rotation around the piece's own axis, seen as a change of width. */
  flip: number;
  flipSpeed: number;
  radius: number;
  age: number;
  life: number;
  /** 0–1, picks colour, tone and shape from the live options. */
  pick: number;
  dust: boolean;
}

const SHAPES: readonly SolidShape[] = ["star", "heart", "spark", "flower"];
const TONES = 3;

/** Fast pop past full size, then settle. */
function popIn(t: number): number {
  if (t >= 1) return 1;
  const back = t - 1;
  return 1 + 2.9 * back ** 3 + 1.9 * back ** 2;
}

const setupStars: CanvasSetup<StarOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  density,
  scale,
  options,
  pointer,
  still,
}) => {
  const pieces: Piece[] = [];
  const sprites = new Map<string, HTMLCanvasElement>();
  const unit = Math.max(0.72, Math.min(1.25, scale));
  const tip = { x: w / 2, y: h / 2 };
  const goal = { x: w / 2, y: h / 2 };
  let phase = 0.4;
  let following = false;
  let idleFor = 1000;
  /** How visible the self-steering light is. The real pointer replaces it. */
  let wand = 1;
  let travelled = 0;

  const sprite = (key: string, create: () => HTMLCanvasElement) => {
    let found = sprites.get(key);
    if (!found) {
      // Colours picked with a slider leave one sprite set behind per step.
      if (sprites.size > 80) sprites.clear();
      found = create();
      sprites.set(key, found);
    }
    return found;
  };

  /** Loops through the upper half, where falling pieces have room. */
  const curve = (t: number) => ({
    x: w / 2 + Math.sin(t) * w * 0.4,
    y: h * 0.4 + Math.sin(t * 2 + 0.5) * h * 0.22 + Math.cos(t * 0.5) * h * 0.05,
  });

  const add = (x: number, y: number, vx: number, vy: number) => {
    const limit = Math.round(420 * density * Math.max(1, options().amount));
    if (pieces.length >= limit) pieces.shift();
    const dust = Math.random() < 0.38;
    const near = Math.random() ** 2;
    pieces.push({
      x,
      y,
      vx,
      vy,
      angle: rand(0, TAU),
      spin: rand(0.015, 0.075) * (Math.random() < 0.5 ? -1 : 1),
      flip: rand(0, TAU),
      flipSpeed: rand(0.03, 0.1),
      radius: dust ? rand(0.9, 2.1) * unit : (5 + near * 17) * unit,
      age: 0,
      life: dust ? rand(45, 110) : rand(100, 200),
      pick: Math.random(),
      dust,
    });
  };

  const shed = (fromX: number, fromY: number, toX: number, toY: number) => {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const distance = Math.hypot(dx, dy);
    if (options().amount === 0) return;
    const every = (4.4 * unit) / Math.max(0.05, options().amount * (0.55 + density * 0.45));
    // A pointer that rests still sheds a few, so the effect never dies under it.
    travelled += Math.min(distance, 260) + 0.7 * unit;
    while (travelled >= every) {
      travelled -= every;
      const at = Math.random();
      const angle = rand(0, TAU);
      const push = rand(0.2, 1.5) * unit;
      add(
        fromX + dx * at + Math.cos(angle) * 5 * unit,
        fromY + dy * at + Math.sin(angle) * 5 * unit,
        Math.cos(angle) * push + Math.max(-4, Math.min(4, dx * 0.09)),
        Math.sin(angle) * push + Math.max(-4, Math.min(4, dy * 0.09)) - 0.7 * unit,
      );
    }
  };

  const reacts = () => options().interactive && !options().still;
  const onMove = (event: PointerEvent) => {
    if (!reacts()) return;
    const at = pointer(event);
    if (!following) Object.assign(tip, at);
    Object.assign(goal, at);
    following = true;
  };
  const onDown = (event: PointerEvent) => {
    if (!reacts()) return;
    onMove(event);
    const count = Math.round(20 * options().amount);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU + rand(-0.2, 0.2);
      const push = rand(2, 6.5) * unit;
      add(goal.x, goal.y, Math.cos(angle) * push, Math.sin(angle) * push - unit);
    }
  };
  const onLeave = () => {
    if (!following) return;
    following = false;
    idleFor = 0;
    // Carry on from the point of the curve nearest to where the pointer left.
    let nearest = Number.POSITIVE_INFINITY;
    for (let t = 0; t < TAU * 2; t += 0.05) {
      const point = curve(t);
      const distance = Math.hypot(point.x - goal.x, point.y - goal.y);
      if (distance < nearest) {
        nearest = distance;
        phase = t;
      }
    }
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onDown, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  const step = () => {
    const { gravity, interactive } = options();
    const fromX = tip.x;
    const fromY = tip.y;
    if (following && interactive) {
      tip.x = goal.x;
      tip.y = goal.y;
      wand *= 0.85;
      shed(fromX, fromY, tip.x, tip.y);
    } else {
      idleFor += 1;
      if (idleFor > 45) {
        // Slower in the bends, quicker through the middle: reads as a hand, not a motor.
        phase += 0.024 + 0.008 * Math.cos(phase * 2);
        const point = curve(phase);
        const ease = Math.min(1, 0.05 + (idleFor - 45) * 0.004);
        tip.x += (point.x - tip.x) * ease;
        tip.y += (point.y - tip.y) * ease;
        wand += (1 - wand) * 0.06;
        shed(fromX, fromY, tip.x, tip.y);
      }
    }

    let kept = 0;
    for (const piece of pieces) {
      piece.age += 1;
      if (piece.age >= piece.life || piece.y > h + 40 || piece.y < -60) continue;
      // Small pieces catch more air.
      const weight = piece.dust ? 0.35 : 0.55 + piece.radius / (26 * unit);
      piece.vy += 0.052 * gravity * weight * unit;
      piece.vx = piece.vx * 0.975 + Math.sin(piece.flip) * 0.022 * unit;
      piece.vy *= 0.985;
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.angle += piece.spin;
      piece.flip += piece.flipSpeed;
      pieces[kept] = piece;
      kept += 1;
    }
    pieces.length = kept;
  };

  let painted = "";
  const render = () => {
    const { shape, colors, size, background } = options();
    const first = CSS.supports("color", colors[0]!) ? colors[0]! : DEFAULT_COLOR;
    if (painted !== `${first}${background}`) {
      painted = `${first}${background}`;
      canvas.style.background = `radial-gradient(ellipse at 50% 30%, color-mix(in srgb, ${first} 11%, transparent), transparent 75%) ${background}`;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (wand > 0.01) {
      const glow = sprite(`glow|${first}`, () => createGlowSprite(first));
      const reach = 95 * unit;
      ctx.globalAlpha = 0.5 * wand;
      ctx.drawImage(glow, tip.x - reach, tip.y - reach, reach * 2, reach * 2);
    }

    for (const piece of pieces) {
      const left = 1 - piece.age / piece.life;
      const color = colors[Math.floor(piece.pick * 7919) % colors.length]!;
      const grow = popIn(piece.age / 13);
      if (piece.dust) {
        const glow = sprite(`glow|${color}`, () => createGlowSprite(color));
        const twinkle = 0.65 + 0.35 * Math.sin(piece.flip * 4);
        const reach = piece.radius * size * 3.2 * grow;
        ctx.globalAlpha = Math.min(1, left * 2.4) * twinkle;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.drawImage(glow, piece.x - reach, piece.y - reach, reach * 2, reach * 2);
        continue;
      }
      const kind = shape === "mix" ? SHAPES[Math.floor(piece.pick * 997) % SHAPES.length]! : shape;
      const tone = Math.floor(piece.pick * 101) % TONES;
      const image = sprite(`${kind}|${tone}|${color}`, () => createPieceSprite(kind, color, tone));
      const end = Math.min(1, left / 0.4);
      const zoom = ((piece.radius * size * grow) / SPRITE_RADIUS) * (0.35 + 0.65 * end) * dpr;
      // Never fully edge-on: a piece that vanishes for a frame reads as flicker.
      const facing = Math.cos(piece.flip);
      const turn = (Math.abs(facing) * 0.82 + 0.18) * (facing < 0 ? -1 : 1);
      const cos = Math.cos(piece.angle) * zoom;
      const sin = Math.sin(piece.angle) * zoom;
      ctx.globalAlpha = end;
      ctx.setTransform(cos * turn, sin * turn, -sin, cos, piece.x * dpr, piece.y * dpr);
      ctx.drawImage(image, -SPRITE / 2, -SPRITE / 2);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (wand > 0.01) {
      ctx.globalAlpha = wand;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 3.4 * unit, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  Object.assign(tip, curve(phase));
  const { repaint } = options();
  repaint.current = render;
  // A still picture waits until the trail has crossed the box.
  const stop = loop(step, { render, warmup: still ? 230 : 170 });

  return () => {
    stop();
    events.abort();
    if (repaint.current === render) repaint.current = null;
  };
};

const validColors = (color: string | string[]): string[] => {
  const colors = (Array.isArray(color) ? color : [color]).filter(Boolean);
  return colors.length > 0 ? colors : [DEFAULT_COLOR];
};

/** The pointer sheds a shower of spinning, glowing stars that pop, tumble down and fade. */
export function StarTrail({
  shape = "star",
  color = DEFAULT_COLOR,
  size = 1,
  amount = 1,
  gravity = 1,
  background = "#06090a",
  interactive = true,
  ...rest
}: StarTrailProps) {
  const repaint = useRef<(() => void) | null>(null);
  const still = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const options: StarOptions = {
    shape: shape === "mix" || SHAPES.includes(shape) ? shape : "star",
    colors: validColors(color),
    size: toNumber(size, 1, 0.2, 5),
    amount: toNumber(amount, 1, 0, 4),
    gravity: toNumber(gravity, 1, -3, 5),
    interactive: Boolean(interactive),
    background,
    still,
    repaint,
  };
  const look = [options.shape, options.size, background, ...options.colors].join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: a paused canvas has no loop to pick these up
  useEffect(() => {
    repaint.current?.();
  }, [look]);

  return (
    <CanvasHost
      {...rest}
      setup={setupStars}
      options={options}
      followsPointer={options.interactive}
      defaultHeight={360}
      label="A shower of spinning stars trailing the pointer"
    />
  );
}
