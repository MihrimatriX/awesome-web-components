"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, hueIndex, seededRandom, TAU, toNumber } from "../core/utils";

export interface HoneycombGridProps extends CanvasEffectProps, InteractiveProps {
  /** Radius of a cell in a medium-sized box, in pixels (16–90). It scales gently with the box. @default 34 */
  cellSize?: number;
  /** Hue the light starts from, in degrees (0–360). @default 185 */
  hue?: number;
  /** How many degrees the light wanders away from `hue` and back; `0` keeps one colour, `360` runs through them all. @default 150 */
  hueRange?: number;
  /** How much of its light a cell passes to its neighbours (0–0.9). @default 0.64 */
  spread?: number;
  /** Colour the dark cells are made of. @default "#12131d" */
  background?: string;
}

type Rgb = readonly [number, number, number];

interface HoneycombOptions {
  cellSize: number;
  hue: number;
  hueRange: number;
  spread: number;
  background: string;
  interactive: boolean;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  strength: number;
}

const DEFAULT_BACKGROUND = "#12131d";
const SQRT3 = Math.sqrt(3);
const MAX_CELLS = 1100;
const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const HALO = 48;
const HALO_STEPS = 36;
/** Up to this much light a level cell is a picture of a resting one with a tint over it. */
const DIM = 0.2;
/** Hue added with every cell the light travels, at a full range. */
const HUE_PER_CELL = 9;
/** From this brightness of the base (0–255) on, light is painted over it instead of added. */
const PALE = 90;
/** Steps without a pointer before the wandering glow returns. */
const IDLE_AFTER = 25;

/** The six corners of a cell standing on its point, and the brightness of the edge after each. */
const CORNERS = Array.from({ length: 6 }, (_, k) => {
  const angle = (TAU * k) / 6 - TAU / 4;
  return [Math.cos(angle), Math.sin(angle)] as const;
});
const EDGE_NORMALS = CORNERS.map((_, k) => {
  const angle = (TAU * (k + 0.5)) / 6 - TAU / 4;
  return [Math.cos(angle), Math.sin(angle)] as const;
});

const rgb = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

/** Lightens (above 0) or darkens (below 0) a colour. */
const shade = (color: Rgb, amount: number): Rgb =>
  amount >= 0 ? mix(color, WHITE, Math.min(1, amount)) : mix(color, BLACK, Math.min(1, -amount));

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

/** Saturated light of each hue; blues are lifted, because they look darker than they measure. */
const LIGHTS: readonly Rgb[] = Array.from({ length: 360 }, (_, hue) => {
  const blue = Math.max(0, 1 - Math.abs(hue - 245) / 50);
  const light = 0.53 + blue * 0.1;
  const chroma = (1 - Math.abs(2 * light - 1)) * 0.96;
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return 255 * (light - (chroma / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4)];
});

/** Lifts the middle of the scale: half-lit cells would look muddy on the dark base. */
const brightness = (power: number) => clamp(1.16 * power ** 0.72 - 0.06, 0, 1);

const setupHoneycomb: CanvasSetup<HoneycombOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  scale,
  options,
  pointer,
  still,
}) => {
  const wanted = options().cellSize * clamp(scale, 0.6, 1.5);
  const r = Math.max(wanted, Math.sqrt((w * h) / (MAX_CELLS * 1.5 * SQRT3)));
  const columnGap = SQRT3 * r;
  const rowGap = 1.5 * r;
  // Odd numbers, so a cell sits in the middle of the box.
  const columns = Math.ceil(w / columnGap / 2) * 2 + 3;
  const rows = Math.ceil(h / rowGap / 2) * 2 + 1;
  const count = columns * rows;
  const middleRow = (rows - 1) / 2;

  const random = seededRandom(94);
  const xs = new Float32Array(count);
  const ys = new Float32Array(count);
  const tones = new Uint8Array(count);
  const neighbours = new Int16Array(count * 6).fill(-1);
  for (let i = 0; i < count; i += 1) {
    const column = i % columns;
    const row = Math.floor(i / columns);
    const shifted = Math.abs(row - middleRow) % 2;
    xs[i] = w / 2 + (column - (columns - 1) / 2 + shifted / 2) * columnGap;
    ys[i] = h / 2 + (row - middleRow) * rowGap;
    tones[i] = Math.floor(random() * 4);
    const near = [
      [column - 1, row],
      [column + 1, row],
      [column - 1 + shifted, row - 1],
      [column + shifted, row - 1],
      [column - 1 + shifted, row + 1],
      [column + shifted, row + 1],
    ] as const;
    near.forEach(([c, l], k) => {
      if (c >= 0 && c < columns && l >= 0 && l < rows) neighbours[i * 6 + k] = l * columns + c;
    });
  }

  const heat = new Float32Array(count);
  const before = new Float32Array(count);
  const hues = new Float32Array(count);
  const tiltX = new Float32Array(count);
  const tiltY = new Float32Array(count);
  const tiltVx = new Float32Array(count);
  const tiltVy = new Float32Array(count);
  const order: number[] = [];
  /** Cells drawn corner by corner this frame. */
  const shaped = new Uint8Array(count);
  const ripples: Ripple[] = [];

  const shrink = r / 5;
  const light = surface(w / shrink, h / shrink);
  const halos = Array.from({ length: HALO_STEPS }, (_, k) => {
    const halo = surface(HALO, HALO);
    const tint = LIGHTS[k * (360 / HALO_STEPS)]!;
    const fade = halo.ctx.createRadialGradient(HALO / 2, HALO / 2, 0, HALO / 2, HALO / 2, HALO / 2);
    for (let s = 0; s <= 6; s += 1) fade.addColorStop(s / 6, rgb(tint, (1 - s / 6) ** 2));
    halo.ctx.fillStyle = fade;
    halo.ctx.fillRect(0, 0, HALO, HALO);
    return halo.canvas;
  });

  let time = 0;
  let idleFor = IDLE_AFTER;
  let untilRipple = 260;
  let base: Rgb = BLACK;
  let pale = false;
  let paintedBackground = "";
  let resting: HTMLCanvasElement[] = [];
  const cell = Math.ceil(r * 2 + 4);

  const hand = { x: w / 2, y: h / 2, power: 0, inside: false };
  const glows = [
    { x: 0, y: 0, power: 1 },
    { x: 0, y: 0, power: 0.8 },
  ];

  const outer = new Float32Array(12);
  const inner = new Float32Array(12);

  /** Turns the plate about the axis across the tilt and projects its corners. */
  const project = (
    into: Float32Array,
    x: number,
    y: number,
    radius: number,
    lift: number,
    tx: number,
    ty: number,
  ) => {
    const angle = Math.hypot(tx, ty);
    const ux = angle > 0 ? tx / angle : 1;
    const uy = angle > 0 ? ty / angle : 0;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let k = 0; k < 6; k += 1) {
      const px = CORNERS[k]![0] * radius;
      const py = CORNERS[k]![1] * radius;
      const along = px * ux + py * uy;
      const across = py * ux - px * uy;
      const depth = lift * cos - along * sin;
      const turned = along * cos + lift * sin;
      const near = 1 / (1 - depth / (r * 4.2));
      into[k * 2] = x + (turned * ux - across * uy) * near;
      into[k * 2 + 1] = y + (turned * uy + across * ux) * near;
    }
  };

  /** 0 when the light keeps one colour, 1 from the default range on. */
  const hueShift = () => Math.min(1, options().hueRange / 150);

  const drawCell = (
    target: CanvasRenderingContext2D,
    x: number,
    y: number,
    tone: number,
    power: number,
    hue: number,
    tx: number,
    ty: number,
  ) => {
    const grow = 1 + power * 0.13;
    project(outer, x, y, r * 0.945 * grow, 0, tx, ty);
    project(inner, x, y, r * 0.76 * grow, r * (0.1 + power * 0.12), tx, ty);

    const dark = mix(base, WHITE, 0.012 + tone * 0.012);
    const glow = brightness(power);
    const lit = LIGHTS[hueIndex(hue)]!;
    const body = mix(dark, lit, glow);

    for (let k = 0; k < 6; k += 1) {
      const next = (k + 1) % 6;
      const [nx, ny] = EDGE_NORMALS[k]!;
      // Lit from the top left; a tilted plate turns its edges into or out of that light.
      const facing = -nx * 0.5 - ny * 0.86 + (nx * tx + ny * ty) * 0.9;
      target.fillStyle = rgb(
        shade(body, facing > 0 ? facing * (0.1 + glow * 0.34) : facing * (0.5 + glow * 0.06)),
      );
      target.beginPath();
      target.moveTo(outer[k * 2]!, outer[k * 2 + 1]!);
      target.lineTo(outer[next * 2]!, outer[next * 2 + 1]!);
      target.lineTo(inner[next * 2]!, inner[next * 2 + 1]!);
      target.lineTo(inner[k * 2]!, inner[k * 2 + 1]!);
      target.fill();
    }

    const face = target.createLinearGradient(
      x - r * 0.4 - tx * r,
      y - r * 0.75 - ty * r,
      x + r * 0.4 - tx * r,
      y + r * 0.8 - ty * r,
    );
    const deep = mix(dark, LIGHTS[hueIndex(hue + 24 * hueShift())]!, glow);
    face.addColorStop(0, rgb(shade(body, 0.02 + glow * 0.26)));
    face.addColorStop(0.5, rgb(shade(body, glow * 0.02)));
    face.addColorStop(1, rgb(shade(deep, -0.24)));
    target.fillStyle = face;
    target.beginPath();
    for (let k = 0; k < 6; k += 1) target.lineTo(inner[k * 2]!, inner[k * 2 + 1]!);
    target.closePath();
    target.fill();
    target.strokeStyle = rgb(shade(body, 0.16 + glow * 0.4), 0.25 + glow * 0.45);
    target.lineWidth = 1;
    target.stroke();
  };

  const tintFace = (x: number, y: number, radius: number, color: Rgb, alpha: number) => {
    ctx.fillStyle = rgb(color, alpha);
    ctx.beginPath();
    for (const corner of CORNERS) ctx.lineTo(x + corner[0] * radius, y + corner[1] * radius);
    ctx.fill();
  };

  const buildResting = (background: string) => {
    base = parseColor(background, DEFAULT_BACKGROUND);
    pale = base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11 > PALE;
    paintedBackground = background;
    resting = Array.from({ length: 4 }, (_, tone) => {
      const tile = surface(cell * dpr, cell * dpr);
      tile.ctx.scale(tile.canvas.width / cell, tile.canvas.height / cell);
      drawCell(tile.ctx, cell / 2, cell / 2, tone, 0, 0, 0, 0);
      return tile.canvas;
    });
  };

  /** Colour of fresh light: it swings through the range rather than jumping at its ends. */
  const sourceHue = (phase = 0) => {
    const { hue, hueRange } = options();
    return hue + hueRange * (0.5 - 0.5 * Math.cos(time * 0.0075 + phase));
  };

  const lightUp = (x: number, y: number, power: number, hue: number) => {
    if (power < 0.01) return;
    const reach = r * 3;
    for (let i = 0; i < count; i += 1) {
      const dx = x - xs[i]!;
      const dy = y - ys[i]!;
      const distance = Math.hypot(dx, dy);
      if (distance > reach) continue;
      const target = power * Math.exp(-((distance / (r * 1.45)) ** 2));
      if (target > heat[i]!) {
        // A dark cell takes the new colour at once, a lit one blends into it.
        hues[i] = heat[i]! < 0.08 ? hue : hues[i]! + (hue - hues[i]!) * 0.14;
        heat[i] = heat[i]! + (target - heat[i]!) * 0.22;
      }
      // The near side is pressed down, like a plate touched at its edge.
      const press = (power * 0.05 * (1 - distance / reach)) / r;
      tiltVx[i] = tiltVx[i]! + dx * press;
      tiltVy[i] = tiltVy[i]! + dy * press;
    }
  };

  const step = () => {
    const { interactive, spread } = options();
    const shift = hueShift();
    time += 1;
    if (!interactive) hand.inside = false;
    idleFor = hand.inside ? 0 : idleFor + 1;
    hand.power += ((hand.inside ? 1 : 0) - hand.power) * (hand.inside ? 0.25 : 0.08);

    before.set(heat);
    for (let i = 0; i < count; i += 1) {
      const own = before[i]!;
      let given = 0;
      let giver = -1;
      for (let k = 0; k < 6; k += 1) {
        const other = neighbours[i * 6 + k]!;
        if (other >= 0 && before[other]! > given) {
          given = before[other]!;
          giver = other;
        }
      }
      given *= spread;
      if (giver >= 0 && given > own && given > 0.004) {
        const hue = hues[giver]! + HUE_PER_CELL * shift;
        hues[i] = own < 0.02 ? hue : hues[i]! + (hue - hues[i]!) * 0.08;
        heat[i] = own + (given - own) * 0.11;
      } else {
        heat[i] = own < 0.003 ? 0 : own * 0.972;
      }
      if (tiltX[i] !== 0 || tiltY[i] !== 0 || tiltVx[i] !== 0 || tiltVy[i] !== 0) {
        tiltVx[i] = (tiltVx[i]! - tiltX[i]! * 0.055) * 0.88;
        tiltVy[i] = (tiltVy[i]! - tiltY[i]! * 0.055) * 0.88;
        tiltX[i] = clamp(tiltX[i]! + tiltVx[i]!, -0.75, 0.75);
        tiltY[i] = clamp(tiltY[i]! + tiltVy[i]!, -0.75, 0.75);
      }
    }

    for (let k = ripples.length - 1; k >= 0; k -= 1) {
      const ripple = ripples[k]!;
      ripple.age += 1;
      const radius = ripple.age * r * 0.17;
      const power = ripple.strength * Math.max(0, 1 - radius / (r * 13));
      if (power <= 0) {
        ripples.splice(k, 1);
        continue;
      }
      for (let i = 0; i < count; i += 1) {
        const dx = xs[i]! - ripple.x;
        const dy = ys[i]! - ripple.y;
        const distance = Math.hypot(dx, dy);
        const front = 1 - Math.abs(distance - radius) / (r * 1.1);
        if (front <= 0) continue;
        const target = power * front;
        if (target > heat[i]!) {
          heat[i] = heat[i]! + (target - heat[i]!) * 0.3;
          hues[i] = hues[i]! + (sourceHue(1.2) + (distance / r) * 5 * shift - hues[i]!) * 0.3;
        }
        tiltVx[i] = tiltVx[i]! + (dx / (distance + 1)) * target * 0.035;
        tiltVy[i] = tiltVy[i]! + (dy / (distance + 1)) * target * 0.035;
      }
    }

    lightUp(hand.x, hand.y, hand.power, sourceHue());

    const wander = clamp((idleFor - IDLE_AFTER) / 60, 0, 1);
    const t = time * 0.011;
    glows.forEach((glow, k) => {
      const side = k === 0 ? 1 : -1;
      glow.x = w * (0.5 + side * 0.34 * Math.sin(t * 1.1 - 0.8) + 0.06 * Math.sin(t * 2.7 + k));
      glow.y = h * (0.5 + side * 0.32 * Math.cos(t * 1.63 - 2.7 + k * 0.5));
      lightUp(glow.x, glow.y, glow.power * wander, sourceHue(k * 2.1));
    });
    untilRipple -= 1;
    if (untilRipple <= 0) {
      untilRipple = 380;
      if (wander === 1) ripples.push({ x: glows[0]!.x, y: glows[0]!.y, age: 0, strength: 0.75 });
    }
  };

  const render = () => {
    const { background } = options();
    if (background !== paintedBackground) buildResting(background);

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = rgb(mix(base, BLACK, 0.72));
    ctx.fillRect(0, 0, w, h);

    light.ctx.globalCompositeOperation = "source-over";
    light.ctx.clearRect(0, 0, light.canvas.width, light.canvas.height);
    light.ctx.globalCompositeOperation = "lighter";
    const size = (r * 5.4) / shrink;
    order.length = 0;
    for (let i = 0; i < count; i += 1) {
      const power = heat[i]!;
      const solid = power > DIM || Math.abs(tiltX[i]!) + Math.abs(tiltY[i]!) > 0.08;
      shaped[i] = solid ? 1 : 0;
      if (solid) order.push(i);
      if (power < 0.1) continue;
      const halo = halos[Math.floor((hueIndex(hues[i]!) / 360) * HALO_STEPS)]!;
      light.ctx.globalAlpha = (power - 0.1) * 0.66;
      light.ctx.drawImage(halo, xs[i]! / shrink - size / 2, ys[i]! / shrink - size / 2, size, size);
    }
    // Light escaping through the gaps, from below the cells.
    ctx.drawImage(light.canvas, 0, 0, w, h);

    for (let i = 0; i < count; i += 1) {
      if (shaped[i]) continue;
      ctx.drawImage(resting[tones[i]!]!, xs[i]! - cell / 2, ys[i]! - cell / 2, cell, cell);
    }
    // Added to the picture below, so its bevel stays visible.
    ctx.globalCompositeOperation = pale ? "source-over" : "lighter";
    for (let i = 0; i < count; i += 1) {
      const glow = shaped[i] ? 0 : brightness(heat[i]!);
      if (glow < 0.01) continue;
      tintFace(xs[i]!, ys[i]!, r * 0.945, LIGHTS[hueIndex(hues[i]!)]!, glow * 0.8);
      if (glow > 0.1) tintFace(xs[i]!, ys[i]!, r * 0.76, WHITE, glow * 0.06);
    }
    ctx.globalCompositeOperation = "source-over";
    // The brightest cells stand highest, so they come last.
    order.sort((a, b) => heat[a]! - heat[b]!);
    for (const i of order) {
      drawCell(ctx, xs[i]!, ys[i]!, tones[i]!, heat[i]!, hues[i]!, tiltX[i]!, tiltY[i]!);
    }

    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = pale ? 0.12 : 0.42;
    ctx.drawImage(light.canvas, 0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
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
    if (!options().interactive) return;
    if (ripples.length > 5) ripples.shift();
    ripples.push({ ...pointer(event as PointerEvent), age: 0, strength: 1 });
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
  idleFor = IDLE_AFTER + 60;
  const stop = loop(step, { render, warmup: still ? 190 : 90 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** A dark honeycomb whose cells light up, tilt and pass shifting colours on to their neighbours. */
export function HoneycombGrid({
  cellSize = 34,
  hue = 185,
  hueRange = 150,
  spread = 0.64,
  background = DEFAULT_BACKGROUND,
  interactive = true,
  ...rest
}: HoneycombGridProps) {
  const repaint = useRef<(() => void) | null>(null);
  const size = toNumber(cellSize, 34, 16, 90);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new colour redraws a paused scene
  useEffect(() => repaint.current?.(), [background]);

  return (
    <CanvasHost
      {...rest}
      setup={setupHoneycomb}
      resetKey={String(size)}
      options={{
        cellSize: size,
        hue: toNumber(hue, 185, -3600, 3600),
        hueRange: toNumber(hueRange, 150, 0, 360),
        spread: toNumber(spread, 0.64, 0, 0.9),
        background,
        interactive: Boolean(interactive),
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={360}
      label="Dark honeycomb with cells lighting up in shifting colours"
    />
  );
}
