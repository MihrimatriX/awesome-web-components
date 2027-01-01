"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, seededRandom, TAU, toNumber } from "../core/utils";

export interface GridSwarmProps extends CanvasEffectProps, InteractiveProps {
  /** Colour of the squares in the middle of the swarm. @default "#fff6c9" */
  color?: string;
  /** Colour towards the rim of the swarm and of the squares it leaves behind. @default "#ffb800" */
  edgeColor?: string;
  /** Background; the outlined cells are a light tint of it. @default "#2b31d9" */
  background?: string;
  /** Size of a cell in a medium-sized box, in pixels (14–70). It scales gently with the box. @default 26 */
  cellSize?: number;
  /** Radius of the swarm in a medium-sized box, in pixels (40–400). @default 165 */
  radius?: number;
}

type Rgb = readonly [number, number, number];

interface SwarmOptions {
  color: string;
  edgeColor: string;
  background: string;
  cellSize: number;
  radius: number;
  interactive: boolean;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Artwork {
  key: string;
  grid: HTMLCanvasElement;
  /** One square for each step from the middle of the swarm to its rim. */
  squares: HTMLCanvasElement[];
  /** Lights up the outline of a cell whose square has left. */
  outline: string;
  hollow: string;
}

const DEFAULTS = { color: "#fff6c9", edgeColor: "#ffb800", background: "#2b31d9" };
const MAX_CELLS = 2200;
const SHADES = 20;
const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
/** Steps without a pointer before the swarm wanders off by itself again. */
const IDLE_AFTER = 50;
/** Steps the effect of a tap stays after the finger has left. */
const TAP_STEPS = 75;

const rgb = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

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

const smooth = (t: number) => t * t * (3 - 2 * t);

const setupSwarm: CanvasSetup<SwarmOptions> = ({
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
  const size = clamp(scale, 0.62, 1.5);
  const cell = Math.max(options().cellSize * size, Math.sqrt((w * h) / MAX_CELLS));
  // One more than fits, so the outer cells run off every side by the same amount.
  const columns = Math.ceil(w / cell) + 1;
  const rows = Math.ceil(h / cell) + 1;
  const count = columns * rows;
  const left = (w - (columns - 1) * cell) / 2;
  const top = (h - (rows - 1) * cell) / 2;
  const box = cell * 0.8;
  /** Side of a square's picture, with room for its shadow. */
  const picture = cell * 2;

  const random = seededRandom(105);
  const offsetX = new Float32Array(count);
  const offsetY = new Float32Array(count);
  const speedX = new Float32Array(count);
  const speedY = new Float32Array(count);
  const spin = new Float32Array(count);
  const spinSpeed = new Float32Array(count);
  const lit = new Float32Array(count);
  /** Distance to the middle of the swarm, 0 to 1 at the rim; larger for stragglers. */
  const reach = new Float32Array(count).fill(1);
  const nimble = Float32Array.from({ length: count }, () => random());
  const order: number[] = [];

  let time = 0;
  let idleFor = IDLE_AFTER + 200;
  let swell = 1;
  let swelling = 0;
  let artwork: Artwork | undefined;
  const hand = { x: 0, y: 0, inside: false, linger: 0 };
  const head = { x: 0, y: 0, vx: 0, vy: 0 };

  const swarmRadius = () => Math.min(options().radius * size, Math.min(w, h) * 0.37);

  const wander = () => {
    const t = time * 0.0135 + 4.65;
    const radius = swarmRadius();
    // Far enough to cross the box, yet never out of it.
    const roomX = clamp(w / 2 - radius * 1.06, w * 0.04, w * 0.32);
    const roomY = clamp(h / 2 - radius * 1.06, h * 0.04, h * 0.3);
    return {
      x: w / 2 + roomX * (0.84 * Math.sin(t) + 0.16 * Math.sin(t * 2.7)),
      y: h / 2 + roomY * Math.sin(t * 1.9 - 0.7),
    };
  };

  const draw = (): Artwork => {
    const { color, edgeColor, background } = options();
    const base = parseColor(background, DEFAULTS.background);
    const core = parseColor(color, DEFAULTS.color);
    const edge = parseColor(edgeColor, DEFAULTS.edgeColor);
    const pale = base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11 > 150;
    const ink = pale ? BLACK : WHITE;

    const grid = surface(w * dpr, h * dpr);
    grid.ctx.scale(dpr, dpr);
    const glow = grid.ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
    glow.addColorStop(0, rgb(mix(base, WHITE, 0.06)));
    glow.addColorStop(1, rgb(mix(base, BLACK, 0.16)));
    grid.ctx.fillStyle = glow;
    grid.ctx.fillRect(0, 0, w, h);
    grid.ctx.beginPath();
    for (let i = 0; i < count; i += 1) {
      const x = left + (i % columns) * cell - box / 2;
      const y = top + Math.floor(i / columns) * cell - box / 2;
      grid.ctx.roundRect(x, y, box, box, box * 0.14);
    }
    grid.ctx.strokeStyle = rgb(ink, 0.24);
    grid.ctx.lineWidth = 1;
    grid.ctx.stroke();

    const squares = Array.from({ length: SHADES }, (_, k) => {
      const art = surface(picture * dpr, picture * dpr);
      art.ctx.scale(art.canvas.width / picture, art.canvas.height / picture);
      const tint = mix(core, edge, smooth(k / (SHADES - 1)));
      const from = (picture - box) / 2;
      art.ctx.shadowColor = rgb(mix(base, BLACK, 0.75), 0.5);
      art.ctx.shadowBlur = cell * 0.28 * dpr;
      const fill = art.ctx.createLinearGradient(from, from, from + box, from + box);
      fill.addColorStop(0, rgb(mix(tint, WHITE, 0.3)));
      fill.addColorStop(0.55, rgb(tint));
      fill.addColorStop(1, rgb(mix(tint, edge, 0.35)));
      art.ctx.fillStyle = fill;
      art.ctx.beginPath();
      art.ctx.roundRect(from, from, box, box, box * 0.16);
      art.ctx.fill();
      return art.canvas;
    });

    return {
      key: `${color}|${edgeColor}|${background}`,
      grid: grid.canvas,
      squares,
      outline: rgb(mix(edge, ink, 0.2)),
      hollow: rgb(mix(base, BLACK, 0.55)),
    };
  };

  const step = () => {
    const { interactive } = options();
    time += 1;
    if (hand.linger > 0) {
      hand.linger -= 1;
      if (hand.linger === 0) hand.inside = false;
    }
    if (!interactive) hand.inside = false;
    idleFor = hand.inside ? 0 : idleFor + 1;

    const path = wander();
    const goal = hand.inside ? hand : path;
    let pull = 0.03;
    if (!hand.inside) pull = 0.02 * clamp((idleFor - IDLE_AFTER) / 120, 0, 1);
    head.vx = (head.vx + (goal.x - head.x) * pull) * 0.8;
    head.vy = (head.vy + (goal.y - head.y) * pull) * 0.8;
    head.x += head.vx;
    head.y += head.vy;
    swelling = (swelling + (1 - swell) * 0.05) * 0.88;
    swell = clamp(swell + swelling, 0.4, 1.7);

    const radius = swarmRadius() * swell;
    // The whole swarm rocks as it goes, on top of the turn each square makes.
    const rock = Math.sin(time * 0.013) * 0.35;

    for (let i = 0; i < count; i += 1) {
      const homeX = left + (i % columns) * cell;
      const homeY = top + Math.floor(i / columns) * cell;
      const dx = homeX - head.x;
      const dy = homeY - head.y;
      const distance = Math.hypot(dx, dy);
      const q = distance / radius;
      const inside = q < 1;

      let goalX = 0;
      let goalY = 0;
      let goalSpin = 0;
      if (inside) {
        // The middle is magnified and the rim crowded, so large squares find room.
        const spread = q > 0 ? (q ** 0.84 * radius * 0.97) / distance : 0;
        const turn = rock * (1 - q * 0.6);
        const c = Math.cos(turn) * spread;
        const s = Math.sin(turn) * spread;
        goalX = head.x + dx * c - dy * s - homeX;
        goalY = head.y + dx * s + dy * c - homeY;
        goalSpin = turn + q * q * 1.5 + 0.12;
        lit[i] = lit[i]! + (1 - lit[i]!) * 0.14;
        reach[i] = reach[i]! + (q - reach[i]!) * 0.3;
      } else {
        if (lit[i] === 0) continue;
        lit[i] = lit[i]! < 0.004 ? 0 : lit[i]! * (0.93 + nimble[i]! * 0.035);
        reach[i] = reach[i]! + (1 - reach[i]!) * 0.1;
        if (lit[i] === 0) {
          offsetX[i] = offsetY[i] = speedX[i] = speedY[i] = spin[i] = spinSpeed[i] = 0;
          continue;
        }
      }

      const eager = inside ? 0.075 + nimble[i]! * 0.06 : 0.05;
      speedX[i] = (speedX[i]! + (goalX - offsetX[i]!) * eager) * 0.76;
      speedY[i] = (speedY[i]! + (goalY - offsetY[i]!) * eager) * 0.76;
      offsetX[i] = offsetX[i]! + speedX[i]!;
      offsetY[i] = offsetY[i]! + speedY[i]!;
      spinSpeed[i] = (spinSpeed[i]! + (goalSpin - spin[i]!) * 0.06) * 0.84;
      spin[i] = spin[i]! + spinSpeed[i]!;
    }
  };

  const render = () => {
    const { color, edgeColor, background } = options();
    if (artwork?.key !== `${color}|${edgeColor}|${background}`) artwork = draw();
    const { grid, squares, outline, hollow } = artwork;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(grid, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    order.length = 0;
    ctx.fillStyle = hollow;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < count; i += 1) {
      if (lit[i]! < 0.01) continue;
      order.push(i);
      const x = left + (i % columns) * cell - box / 2;
      const y = top + Math.floor(i / columns) * cell - box / 2;
      ctx.beginPath();
      ctx.roundRect(x, y, box, box, box * 0.14);
      ctx.globalAlpha = lit[i]! * 0.34;
      ctx.fill();
      ctx.globalAlpha = lit[i]! * 0.6;
      ctx.stroke();
    }

    // The middle of the swarm lies on top.
    order.sort((a, b) => reach[b]! - reach[a]!);
    for (const i of order) {
      const q = Math.min(1, reach[i]!);
      const grow = (1.24 - q * 0.62) * smooth(Math.min(1, lit[i]! * 1.15));
      const c = Math.cos(spin[i]!) * grow * dpr;
      const s = Math.sin(spin[i]!) * grow * dpr;
      ctx.setTransform(
        c,
        s,
        -s,
        c,
        (left + (i % columns) * cell + offsetX[i]!) * dpr,
        (top + Math.floor(i / columns) * cell + offsetY[i]!) * dpr,
      );
      ctx.globalAlpha = Math.min(1, lit[i]! * 2.4);
      ctx.drawImage(
        squares[Math.round(q * (SHADES - 1))]!,
        -picture / 2,
        -picture / 2,
        picture,
        picture,
      );
    }
    ctx.globalAlpha = 1;
  };

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const point = pointer(event);
    hand.x = point.x;
    hand.y = point.y;
    hand.inside = true;
    hand.linger = 0;
  };
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch" && hand.inside) hand.linger = TAP_STEPS;
    else hand.inside = false;
  };
  /** A click scatters the squares; the swarm gathers them again. */
  const onClick = (event: MouseEvent) => {
    if (!options().interactive) return;
    const point = pointer(event as PointerEvent);
    swelling += 0.1;
    for (const i of order) {
      const dx = left + (i % columns) * cell + offsetX[i]! - point.x;
      const dy = top + Math.floor(i / columns) * cell + offsetY[i]! - point.y;
      const distance = Math.hypot(dx, dy);
      const angle = distance > 1 ? Math.atan2(dy, dx) : nimble[i]! * TAU;
      const force = (cell * (1 + nimble[i]! * 2.6)) / (1 + distance / (cell * 7));
      speedX[i] = speedX[i]! + Math.cos(angle) * force;
      speedY[i] = speedY[i]! + Math.sin(angle) * force;
      spinSpeed[i] = spinSpeed[i]! + (nimble[i]! - 0.5) * 0.9;
    }
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerdown", onPointer, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });
  canvas.addEventListener("click", onClick, { signal });

  Object.assign(head, wander());
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: 60 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** A grid of outlined cells whose squares gather in a round swarm that flows after the pointer. */
export function GridSwarm({
  color = DEFAULTS.color,
  edgeColor = DEFAULTS.edgeColor,
  background = DEFAULTS.background,
  cellSize = 26,
  radius = 165,
  interactive = true,
  ...rest
}: GridSwarmProps) {
  const repaint = useRef<(() => void) | null>(null);
  const cell = toNumber(cellSize, 26, 14, 70);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new colour redraws a paused scene
  useEffect(() => repaint.current?.(), [color, edgeColor, background]);

  return (
    <CanvasHost
      {...rest}
      setup={setupSwarm}
      resetKey={String(cell)}
      options={{
        color,
        edgeColor,
        background,
        cellSize: cell,
        radius: toNumber(radius, 165, 40, 400),
        interactive: Boolean(interactive),
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={360}
      label="Bright squares gathering in a swarm over a grid"
    />
  );
}
