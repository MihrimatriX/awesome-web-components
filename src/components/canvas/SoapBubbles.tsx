"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, rand, TAU, toNumber } from "../core/utils";
import {
  backdropSprite,
  dropletSprite,
  filmSprite,
  outOfFocus,
  parseColor,
  pickLevel,
  SPRITE,
  SPRITE_RADIUS,
  shineSprite,
  withSmaller,
} from "./SoapBubblesSprites";

export interface SoapBubblesProps extends CanvasEffectProps, InteractiveProps {
  /** Bubble count multiplier (0.2–3). The base count already follows the box size. @default 1 */
  density?: number;
  /** Bubble size multiplier (0.4–2). @default 1 */
  size?: number;
  /** How strongly the film shimmers in rainbow colours, 0 (clear) – 1. @default 1 */
  iridescence?: number;
  /** Main colour of the soft backdrop; its light and dark ends are mixed from it. @default "#7fcac8" */
  background?: string;
  /** Called with the running total each time the user pops a bubble. */
  onPop?: (popped: number) => void;
}

interface BubbleOptions {
  density: number;
  size: number;
  iridescence: number;
  background: string;
  interactive: boolean;
  speed: number;
  stopped: boolean;
  popped: () => void;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0 (far, out of focus) – 1 (near). */
  depth: number;
  radius: number;
  /** 0–1 while a freshly blown bubble swells up. */
  growth: number;
  lift: number;
  phase: number;
  spin: number;
  film: number;
  /** Swing of the wobble and the axis it runs along. */
  wobble: number;
  axis: number;
  /** Height at which it bursts on its own; below zero it leaves through the top. */
  apex: number;
}

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  sprite: number;
}

interface Burst {
  x: number;
  y: number;
  radius: number;
  age: number;
  film: number;
}

const DEFAULT_BACKGROUND = "#7fcac8";
/** Steps of a sequence that fills space evenly: place, depth, height and size never clump. */
const SPREAD = { x: 0.8567, depth: 0.7339, y: 0.6287, size: 0.5386 };
const FOCUS = 0.32;
const MAX_DROPLETS = 320;
const BURST_LIFE = 16;
const TINTS = [
  [255, 255, 255],
  [255, 190, 225],
  [170, 240, 255],
  [255, 236, 170],
  [200, 190, 255],
] as const;

const setupBubbles: CanvasSetup<BubbleOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density: budget,
  dpr,
  scale,
  options,
  pointer,
}) => {
  const unit = Math.min(Math.sqrt(w * h) * 0.125, Math.min(w, h) * 0.2);
  const pace = Math.max(0.6, scale);
  const films = [0.4, 2.3, 4.6].map((seed) => withSmaller(filmSprite(seed, true)));
  const clear = withSmaller(filmSprite(1.2, false));
  const shine = withSmaller(shineSprite());
  const blurred = films.map((film) => outOfFocus([film[2]!, shine[2]!]));
  const blurredClear = outOfFocus([clear[2]!, shine[2]!]);
  const droplets = TINTS.map((tint) => dropletSprite(tint));

  const bubbles: Bubble[] = [];
  const spray: Droplet[] = [];
  const bursts: Burst[] = [];
  const touch = { x: -1e4, y: -1e4, vx: 0, vy: 0, strength: 0 };
  let spawned = Math.floor(rand(0, 1000));
  let time = rand(0, 500);
  let backdrop: HTMLCanvasElement | undefined;
  let paintedColor = "";

  const radiusOf = (bubble: Bubble) => {
    const t = bubble.growth - 1;
    // Overshoots a little before it settles, like a bubble leaving the wand.
    const swell = t >= 0 ? 1 : 1 + 2.7 * t ** 3 + 1.7 * t ** 2;
    return Math.max(0.5, bubble.radius * options().size * swell);
  };

  const launch = (bubble: Bubble, anywhere: boolean) => {
    spawned += 1;
    const depth = (spawned * SPREAD.depth) % 1;
    const large = ((spawned * SPREAD.size) % 1) ** 1.9;
    bubble.depth = depth;
    bubble.radius =
      depth < FOCUS ? unit * rand(0.16, 0.46) : unit * (0.24 + large * 0.95) * (0.75 + depth * 0.4);
    bubble.x = ((spawned * SPREAD.x + rand(-0.03, 0.03) + 1) % 1) * w;
    bubble.y = anywhere
      ? (((spawned * SPREAD.y) % 1) * 1.13 - 0.05) * h
      : h + bubble.radius * 2 + rand(0, h * 0.25);
    bubble.lift = (0.32 + depth * 0.5) * rand(0.75, 1.25) * pace;
    bubble.vx = 0;
    bubble.vy = -bubble.lift;
    bubble.growth = 1;
    bubble.phase = rand(0, TAU);
    bubble.spin = rand(-0.004, 0.004);
    bubble.film = Math.floor(rand(0, films.length));
    bubble.wobble = rand(0.02, 0.05);
    bubble.axis = rand(0, TAU);
    bubble.apex = depth >= FOCUS && Math.random() < 0.4 ? h * rand(0.12, 0.5) : -1e4;
    if (anywhere && bubble.apex > bubble.y) bubble.apex = -1e4;
    return bubble;
  };

  const arrange = () => bubbles.sort((a, b) => a.depth - b.depth);

  const syncCount = () => {
    const base = 9 + (w * h) / (unit * unit * 2.6);
    const count = Math.round(base * options().density * Math.max(0.7, budget));
    if (bubbles.length === count) return;
    while (bubbles.length < count) bubbles.push(launch({} as Bubble, true));
    bubbles.length = count;
    arrange();
  };

  const splash = (bubble: Bubble) => {
    const radius = radiusOf(bubble);
    bursts.push({ x: bubble.x, y: bubble.y, radius, age: 0, film: bubble.film });
    const amount = Math.min(MAX_DROPLETS - spray.length, Math.round(14 + radius * 0.5));
    const offset = rand(0, TAU);
    for (let i = 0; i < amount; i += 1) {
      const angle = offset + (i / amount) * TAU + rand(-0.12, 0.12);
      const force = (0.5 + Math.random() ** 2 * 2.4) * (0.7 + radius / unit) * pace;
      const inset = rand(0.82, 1.02);
      spray.push({
        x: bubble.x + Math.cos(angle) * radius * inset,
        y: bubble.y + Math.sin(angle) * radius * inset,
        vx: Math.cos(angle) * force + bubble.vx * 0.5,
        vy: Math.sin(angle) * force - 0.5 * pace,
        age: 0,
        life: rand(26, 62),
        size: rand(3, 6 + Math.min(7, radius * 0.1)) * Math.max(0.8, pace),
        sprite: Math.floor(rand(0, TINTS.length)),
      });
    }
    // The puff of air rocks the neighbours.
    for (const other of bubbles) {
      if (other === bubble) continue;
      const dx = other.x - bubble.x;
      const dy = other.y - bubble.y;
      const gap = Math.hypot(dx, dy) || 1;
      const near = 1 - gap / (radius * 3.2 + unit);
      if (near <= 0) continue;
      other.vx += (dx / gap) * near * 1.6 * pace;
      other.vy += (dy / gap) * near * 1.6 * pace;
      other.wobble = Math.min(0.17, other.wobble + near * 0.1);
    }
  };

  const pop = (bubble: Bubble) => {
    splash(bubble);
    launch(bubble, false);
    arrange();
  };

  const findBubble = (x: number, y: number) => {
    for (let i = bubbles.length - 1; i >= 0; i -= 1) {
      const bubble = bubbles[i]!;
      if (bubble.growth <= 0) continue;
      const reach = radiusOf(bubble) + 8;
      if (Math.hypot(bubble.x - x, bubble.y - y) < reach) return bubble;
    }
    return undefined;
  };

  /** A tap on empty air blows a few new bubbles there; the ones furthest up make room. */
  const blow = (x: number, y: number) => {
    const spare = [...bubbles].sort((a, b) => a.y - b.y).slice(0, 4);
    spare.forEach((bubble, index) => {
      launch(bubble, false);
      bubble.depth = rand(0.5, 1);
      bubble.radius = unit * rand(0.2, 0.55);
      bubble.x = x + rand(-6, 6);
      bubble.y = y + rand(-6, 6);
      bubble.growth = -index * 0.25;
      bubble.vx = rand(-1.3, 1.3) * pace;
      bubble.vy = rand(-1.6, 0.4) * pace;
      bubble.wobble = 0.13;
      bubble.apex = -1e4;
    });
    arrange();
  };

  const step = () => {
    const { speed } = options();
    syncCount();
    time += speed;
    touch.strength *= 1 - 0.05 * speed;
    touch.vx *= 1 - 0.14 * speed;
    touch.vy *= 1 - 0.14 * speed;
    const breeze = (Math.sin(time * 0.007) + Math.sin(time * 0.0031 + 2) * 0.7) * 0.16 * pace;

    for (let i = 0; i < bubbles.length; i += 1) {
      const bubble = bubbles[i]!;
      if (bubble.growth < 1) {
        bubble.growth = Math.min(1, bubble.growth + 0.035 * speed);
        if (bubble.growth <= 0) continue;
      }
      const radius = radiusOf(bubble);
      const sway = Math.sin(time * 0.018 + bubble.phase) * 0.26 * pace;
      const ease = 1 - 0.965 ** speed;
      bubble.vx += (breeze * (0.5 + bubble.depth) + sway - bubble.vx) * ease;
      bubble.vy += (-bubble.lift - bubble.vy) * ease;

      if (touch.strength > 0.02 && bubble.depth >= FOCUS) {
        const dx = bubble.x - touch.x;
        const dy = bubble.y - touch.y;
        const gap = Math.hypot(dx, dy) || 1;
        const near = 1 - gap / (radius + unit * 1.5);
        if (near > 0) {
          const push = near * touch.strength * speed;
          const shove = Math.min(0.11, Math.hypot(touch.vx, touch.vy) * 0.008);
          bubble.vx += ((dx / gap) * 0.07 * pace + touch.vx * 0.032) * push;
          bubble.vy += ((dy / gap) * 0.07 * pace + touch.vy * 0.032) * push;
          bubble.wobble = Math.min(0.16, bubble.wobble + shove * push);
          if (shove > 0.02) bubble.axis = Math.atan2(touch.vy, touch.vx);
        }
      }

      // Bubbles of the same depth nudge each other instead of crossing.
      for (let j = i + 1; j < bubbles.length; j += 1) {
        const other = bubbles[j]!;
        if (other.depth - bubble.depth > 0.3) break;
        if (bubble.depth < FOCUS || other.growth <= 0) continue;
        const dx = other.x - bubble.x;
        const dy = other.y - bubble.y;
        const reach = radiusOf(other);
        const room = (radius + reach) * 0.97;
        const squared = dx * dx + dy * dy;
        if (squared >= room * room || squared === 0) continue;
        const gap = Math.sqrt(squared);
        const force = ((room - gap) / room) * 0.16 * speed;
        const weight = radius / (radius + reach);
        bubble.vx -= (dx / gap) * force * (1 - weight) * 2;
        bubble.vy -= (dy / gap) * force * (1 - weight) * 2;
        other.vx += (dx / gap) * force * weight * 2;
        other.vy += (dy / gap) * force * weight * 2;
      }

      bubble.x += bubble.vx * speed;
      bubble.y += bubble.vy * speed;
      bubble.wobble += (0.022 - bubble.wobble) * (1 - 0.975 ** speed);
      if (bubble.x < -radius * 1.5) bubble.x = w + radius * 1.4;
      if (bubble.x > w + radius * 1.5) bubble.x = -radius * 1.4;

      if (bubble.y < bubble.apex + 24) bubble.wobble = Math.min(0.1, bubble.wobble + 0.004 * speed);
      if (bubble.y < bubble.apex) splash(bubble);
      if (bubble.y < bubble.apex || bubble.y < -radius * 1.3) launch(bubble, false);
    }

    for (let i = spray.length - 1; i >= 0; i -= 1) {
      const drop = spray[i]!;
      drop.age += speed;
      drop.vx *= 1 - 0.05 * speed;
      drop.vy = drop.vy * (1 - 0.05 * speed) + 0.07 * pace * speed;
      drop.x += drop.vx * speed;
      drop.y += drop.vy * speed;
      if (drop.age >= drop.life) {
        spray[i] = spray[spray.length - 1]!;
        spray.pop();
      }
    }
    for (let i = bursts.length - 1; i >= 0; i -= 1) {
      const burst = bursts[i]!;
      burst.age += speed;
      if (burst.age >= BURST_LIFE) bursts.splice(i, 1);
    }
  };

  const drawBubble = (bubble: Bubble, iridescence: number) => {
    const radius = radiusOf(bubble);
    if (bubble.growth <= 0 || bubble.y > h + radius || bubble.y < -radius) return;
    const swing = Math.sin(time * (0.16 - Math.min(0.1, radius * 0.0009)) + bubble.phase);
    const stretch = 1 + bubble.wobble * swing;
    const turn = bubble.phase + time * bubble.spin;

    ctx.save();
    ctx.translate(bubble.x, bubble.y);
    ctx.rotate(bubble.axis);
    ctx.scale(stretch, 1 / stretch);
    ctx.rotate(-bubble.axis);

    if (bubble.depth < FOCUS) {
      // Four fifths of the blurred sprite are bubble, the rest is soft edge.
      const size = radius * 2 * (40 / 32) * (SPRITE / 2 / SPRITE_RADIUS);
      const alpha = 0.38 + bubble.depth;
      ctx.globalAlpha = alpha * iridescence;
      ctx.drawImage(blurred[bubble.film]!, -size / 2, -size / 2, size, size);
      ctx.globalAlpha = alpha * (1 - iridescence);
      ctx.drawImage(blurredClear, -size / 2, -size / 2, size, size);
      ctx.restore();
      return;
    }

    const size = (radius * SPRITE) / SPRITE_RADIUS;
    ctx.save();
    ctx.rotate(turn);
    if (iridescence > 0) {
      ctx.globalAlpha = iridescence;
      ctx.drawImage(pickLevel(films[bubble.film]!, size * dpr), -size / 2, -size / 2, size, size);
    }
    if (iridescence < 1) {
      ctx.globalAlpha = 1 - iridescence;
      ctx.drawImage(pickLevel(clear, size * dpr), -size / 2, -size / 2, size, size);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.drawImage(pickLevel(shine, size * dpr), -size / 2, -size / 2, size, size);
    ctx.restore();
  };

  const render = () => {
    const { background, iridescence } = options();
    if (!backdrop || background !== paintedColor) {
      backdrop = backdropSprite(w, h, parseColor(background, DEFAULT_BACKGROUND));
      paintedColor = background;
    }
    syncCount();
    ctx.globalAlpha = 1;
    ctx.drawImage(backdrop, 0, 0, w, h);
    for (const bubble of bubbles) drawBubble(bubble, iridescence);

    // The film tears open: its rim races outwards in shreds while it fades.
    for (const burst of bursts) {
      const t = clamp(burst.age / BURST_LIFE, 0, 1);
      const fade = (1 - t) ** 2;
      const reach = burst.radius * (1 + 0.3 * (1 - (1 - t) ** 3));
      const size = (reach * SPRITE) / SPRITE_RADIUS;
      ctx.globalAlpha = fade * 0.5;
      ctx.drawImage(
        pickLevel(films[burst.film]!, size * dpr),
        burst.x - size / 2,
        burst.y - size / 2,
        size,
        size,
      );
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(0.6, burst.radius * 0.045 * (1 - t));
      ctx.setLineDash([burst.radius * (0.3 - t * 0.2), burst.radius * (0.06 + t * 0.26)]);
      ctx.beginPath();
      ctx.arc(burst.x, burst.y, reach, 0, TAU);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    for (const drop of spray) {
      const left = 1 - drop.age / drop.life;
      const size = drop.size * (0.5 + left * 0.5);
      ctx.globalAlpha = Math.min(1, left * 1.8);
      ctx.drawImage(
        droplets[drop.sprite]!,
        drop.x - size / 2,
        drop.y - size / 2,
        size,
        size * (1 + Math.min(0.5, Math.abs(drop.vy) * 0.12)),
      );
    }
    ctx.globalAlpha = 1;
  };

  const onMove = (event: PointerEvent) => {
    if (!options().interactive) {
      canvas.style.cursor = "";
      return;
    }
    const pos = pointer(event);
    if (touch.strength > 0.05) {
      touch.vx = clamp(touch.vx * 0.5 + (pos.x - touch.x) * 0.5, -40, 40);
      touch.vy = clamp(touch.vy * 0.5 + (pos.y - touch.y) * 0.5, -40, 40);
    }
    touch.x = pos.x;
    touch.y = pos.y;
    touch.strength = 1;
    canvas.style.cursor = findBubble(pos.x, pos.y) ? "pointer" : "";
  };
  // `click`, not `pointerdown`: a finger that only scrolls the page must not pop anything.
  const onClick = (event: MouseEvent) => {
    const { interactive, stopped, popped } = options();
    if (!interactive) return;
    const pos = pointer(event as PointerEvent);
    const hit = findBubble(pos.x, pos.y);
    if (stopped) {
      if (!hit) return;
      launch(hit, true);
      arrange();
      render();
    } else if (hit) pop(hit);
    else blow(pos.x, pos.y);
    if (hit) popped();
  };

  const events = new AbortController();
  canvas.addEventListener("pointermove", onMove, { signal: events.signal });
  canvas.addEventListener("click", onClick, { signal: events.signal });

  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, nativeSpeed: true, warmup: 90 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
    canvas.style.cursor = "";
  };
};

/** Iridescent soap bubbles that drift up, wobble when pushed and burst into droplets when popped. */
export function SoapBubbles({
  density = 1,
  size = 1,
  iridescence = 1,
  background = DEFAULT_BACKGROUND,
  interactive = true,
  onPop,
  speed,
  ...rest
}: SoapBubblesProps) {
  const repaint = useRef<(() => void) | null>(null);
  const total = useRef(0);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const count = toNumber(density, 1, 0.2, 3);
  const scale = toNumber(size, 1, 0.4, 2);
  const shimmer = toNumber(iridescence, 1, 0, 1);
  const rate = toNumber(speed, 1, 0, 4);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props redraw a paused scene
  useEffect(() => repaint.current?.(), [count, scale, shimmer, background]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupBubbles}
      options={{
        density: count,
        size: scale,
        iridescence: shimmer,
        background,
        interactive: Boolean(interactive),
        speed: rate,
        stopped: stopped || rate === 0,
        popped: () => {
          total.current += 1;
          onPop?.(total.current);
        },
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={380}
      label="Soap bubbles drifting upwards"
    />
  );
}
