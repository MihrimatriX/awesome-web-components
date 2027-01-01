"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, rand, TAU, toNumber } from "../core/utils";
import {
  buildVillage,
  drawSnow,
  flakeSprite,
  glowSprite,
  type Ledge,
  parseColor,
  windowLight,
} from "./SnowfallScene";

export interface SnowfallProps extends CanvasEffectProps, InteractiveProps {
  /** Amount of falling snow (0.2–3). @default 1 */
  density?: number;
  /** Steady wind from -1 (blows left) to 1 (blows right). @default 0.25 */
  wind?: number;
  /** How fast snow piles up on hills and roofs (0–4); 0 keeps it as it is. @default 1 */
  buildUp?: number;
  /** Colour of the lit windows. @default "#ffc164" */
  lightColor?: string;
}

interface SnowOptions {
  density: number;
  wind: number;
  buildUp: number;
  lightColor: string;
  interactive: boolean;
  speed: number;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  /** Own falling speed it always returns to. */
  sink: number;
  phase: number;
  /** Depth on the hill where it lands. */
  end: number;
}

interface FlakeLayer {
  flakes: Flake[];
  share: number;
  size: readonly [number, number];
  sink: readonly [number, number];
  alpha: number;
  /** How much of a gust reaches it. */
  drag: number;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  age: number;
  life: number;
  size: number;
}

const DEFAULT_LIGHT = "#ffc164";
const COLUMNS = 26;
const ROWS = 14;
const MAX_POWDER = 260;
/** Place across the box, height above its lower edge and width of the hollows. */
const HOLLOWS = [
  [0.2, 0.42, 0.42],
  [0.55, 0.3, 0.5],
  [0.86, 0.5, 0.4],
  [0.4, 0.05, 0.6],
] as const;

const setupSnowfall: CanvasSetup<SnowOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  density: budget,
  options,
  pointer,
  still,
}) => {
  const village = buildVillage(w, h, dpr);
  const { unit, houses, hill, bank } = village;
  const crisp = flakeSprite(false);
  const soft = flakeSprite(true);
  const smoke = glowSprite([222, 226, 246]);
  const shadow = glowSprite([104, 126, 190]);
  const roofs = houses.map((house) => house.ledge);
  const pace = clamp(unit / 420, 0.55, 1.5);

  const layers: FlakeLayer[] = [
    { flakes: [], share: 0.5, size: [1.3, 2.3], sink: [0.28, 0.5], alpha: 0.62, drag: 0.35 },
    { flakes: [], share: 0.34, size: [2.8, 4.6], sink: [0.55, 0.9], alpha: 0.92, drag: 0.8 },
    { flakes: [], share: 0.14, size: [5.4, 8.5], sink: [1, 1.5], alpha: 0.95, drag: 1 },
    { flakes: [], share: 0.016, size: [20, 40], sink: [1.9, 2.8], alpha: 0.3, drag: 1.1 },
  ];
  const powder: Flake[] = [];
  const puffs: Puff[] = [];

  /** Gusts live on a coarse grid that spreads and calms down by itself. */
  const gustX = new Float32Array(COLUMNS * ROWS);
  const gustY = new Float32Array(COLUMNS * ROWS);
  const spare = new Float32Array(COLUMNS * ROWS);
  let stirred = 0;
  const hand = { x: 0, y: 0, active: false };

  let time = rand(0, 500);
  let lightName = DEFAULT_LIGHT;
  let lights = windowLight(village, w, h, dpr, parseColor(DEFAULT_LIGHT, DEFAULT_LIGHT));

  const cell = (x: number, y: number) =>
    clamp(Math.floor((y / h) * ROWS), 0, ROWS - 1) * COLUMNS +
    clamp(Math.floor((x / w) * COLUMNS), 0, COLUMNS - 1);

  const calm = (grid: Float32Array, speed: number) => {
    const keep = 0.975 ** speed;
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLUMNS; x += 1) {
        const i = y * COLUMNS + x;
        const left = grid[x > 0 ? i - 1 : i]!;
        const right = grid[x < COLUMNS - 1 ? i + 1 : i]!;
        const above = grid[y > 0 ? i - COLUMNS : i]!;
        const below = grid[y < ROWS - 1 ? i + COLUMNS : i]!;
        spare[i] = (grid[i]! * 0.84 + (left + right + above + below) * 0.04) * keep;
      }
    }
    grid.set(spare);
  };

  const blowAt = (x: number, y: number, vx: number, vy: number) => {
    const reach = unit * 0.25;
    for (let row = 0; row < ROWS; row += 1) {
      for (let column = 0; column < COLUMNS; column += 1) {
        const dx = ((column + 0.5) / COLUMNS) * w - x;
        const dy = ((row + 0.5) / ROWS) * h - y;
        const near = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
        if (near < 0.03) continue;
        const i = row * COLUMNS + column;
        gustX[i] = clamp(gustX[i]! + vx * near, -7, 7);
        gustY[i] = clamp(gustY[i]! + vy * near, -5, 5);
      }
    }
    stirred = 240;
  };

  const place = (flake: Flake, layer: FlakeLayer, anywhere: boolean) => {
    const nearness = Math.random();
    flake.size = (layer.size[0] + nearness * (layer.size[1] - layer.size[0])) * pace;
    flake.sink = (layer.sink[0] + nearness * (layer.sink[1] - layer.sink[0])) * pace;
    flake.x = rand(-0.06, 1.06) * w;
    flake.y = anywhere ? rand(-0.05, 1) * h : -flake.size - rand(0, h * 0.12);
    flake.vx = 0;
    flake.vy = flake.sink;
    flake.phase = rand(0, TAU);
    flake.end = Math.random() ** 1.6;
    return flake;
  };

  const syncCount = () => {
    const base = Math.sqrt(w * h) * options().density * Math.max(0.6, budget);
    for (const layer of layers) {
      const count = Math.max(1, Math.round(base * layer.share));
      while (layer.flakes.length < count) layer.flakes.push(place({} as Flake, layer, true));
      layer.flakes.length = count;
    }
  };

  /** Bare height and column of a ledge under `x`, or nothing beside it. */
  const columnOf = (ledge: Ledge, x: number) => {
    const { xs } = ledge;
    const first = xs[0]!;
    const last = xs[xs.length - 1]!;
    if (x < first || x > last) return -1;
    return Math.round(((x - first) / (last - first)) * (xs.length - 1));
  };

  const settle = (ledge: Ledge, x: number, amount: number) => {
    const at = columnOf(ledge, x);
    if (at < 0) return;
    for (let i = Math.max(0, at - 2); i <= Math.min(ledge.xs.length - 1, at + 2); i += 1) {
      const share = 1 - Math.abs(i - at) * 0.34;
      const left = 1 - ledge.snow[i]! / ledge.room[i]!;
      ledge.snow[i] = ledge.snow[i]! + Math.max(0, left) * share * amount;
    }
  };

  const levelOut = (ledge: Ledge, speed: number) => {
    const { snow } = ledge;
    for (let i = 1; i < snow.length - 1; i += 1) {
      const middle = (snow[i - 1]! + snow[i + 1]!) / 2;
      snow[i] = snow[i]! + (middle - snow[i]!) * 0.006 * speed;
    }
  };

  const lift = (x: number, y: number, vx: number, size: number) => {
    if (powder.length >= MAX_POWDER) return;
    powder.push({
      x: x + rand(-5, 5),
      y,
      vx: vx * rand(0.25, 0.7),
      vy: -rand(0.4, 1.9) * pace,
      size: rand(2, 4.4) * size * pace,
      sink: rand(0.35, 0.8) * pace,
      phase: rand(0, TAU),
      end: y + unit * rand(0.02, 0.14),
    });
  };

  /** A strong gust close to a ledge carries its snow away as powder. */
  const sweep = (ledge: Ledge, speed: number, size: number) => {
    const { xs, ys, snow, room } = ledge;
    for (let i = 0; i < xs.length; i += 1) {
      const y = ys[i]! - snow[i]!;
      const at = cell(xs[i]!, y - unit * 0.02);
      const force = Math.abs(gustX[at]!) + Math.abs(gustY[at]!) * 0.6;
      if (force < 1.4 || snow[i]! < room[i]! * 0.12) continue;
      snow[i] = snow[i]! - room[i]! * 0.006 * Math.min(3, force) * speed;
      if (Math.random() < 0.24 * speed) lift(xs[i]!, y, gustX[at]!, size);
    }
  };

  const drift = (flake: Flake, drag: number, speed: number) => {
    const steady = (options().wind * 1.5 + Math.sin(time * 0.004 + flake.y / h) * 0.3) * pace;
    const at = cell(flake.x, flake.y);
    const swing = Math.sin(time * 0.022 + flake.phase) * 0.32 * pace;
    const aimX = steady * (0.3 + drag * 0.7) + swing + gustX[at]! * drag;
    const aimY = flake.sink + gustY[at]! * drag * 0.8;
    const ease = 1 - 0.93 ** speed;
    flake.vx += (aimX - flake.vx) * ease;
    flake.vy += (aimY - flake.vy) * ease;
    flake.x += flake.vx * speed;
    flake.y += flake.vy * speed;
  };

  const land = (flake: Flake, index: number) => {
    const amount = options().buildUp * unit * 0.00085 * (index === 1 ? 1 : 1.5);
    if (index === 1) {
      for (const roof of roofs) {
        const at = columnOf(roof, flake.x);
        if (at < 0) continue;
        const surfaceY = roof.ys[at]! - roof.snow[at]!;
        if (flake.y > surfaceY && flake.y < surfaceY + unit * 0.03) {
          settle(roof, flake.x, amount * 2.4);
          return true;
        }
      }
      const at = columnOf(hill, flake.x);
      if (at < 0) return flake.y > h;
      if (flake.y < hill.ys[at]! + flake.end * unit * 0.13) return false;
      settle(hill, flake.x, amount);
      return true;
    }
    if (index === 2) {
      const at = columnOf(bank, flake.x);
      if (at < 0) return flake.y > h;
      if (flake.y < bank.ys[at]! - bank.snow[at]! + flake.end * unit * 0.09) return false;
      settle(bank, flake.x, amount * 2.2);
      return true;
    }
    return flake.y > (index === 0 ? h * 0.74 : h + flake.size);
  };

  const step = () => {
    const { speed, buildUp } = options();
    time += speed;
    syncCount();
    if (stirred > 0) {
      stirred -= speed;
      calm(gustX, speed);
      calm(gustY, speed);
      sweep(bank, speed, 1.15);
      sweep(hill, speed, 0.7);
      for (const roof of roofs) sweep(roof, speed, 0.7);
      if (stirred <= 0) {
        gustX.fill(0);
        gustY.fill(0);
      }
    }

    for (const [index, layer] of layers.entries()) {
      for (const flake of layer.flakes) {
        drift(flake, layer.drag, speed);
        if (land(flake, index)) {
          place(flake, layer, false);
          continue;
        }
        const edge = w * 0.07 + flake.size;
        if (flake.x < -edge) flake.x = w + edge * 0.9;
        else if (flake.x > w + edge) flake.x = -edge * 0.9;
      }
    }
    if (buildUp > 0) {
      levelOut(hill, speed);
      levelOut(bank, speed);
      for (const roof of roofs) levelOut(roof, speed);
    }

    for (let i = powder.length - 1; i >= 0; i -= 1) {
      const flake = powder[i]!;
      drift(flake, 1, speed);
      if (flake.y > flake.end && flake.vy > 0) {
        powder[i] = powder[powder.length - 1]!;
        powder.pop();
      }
    }

    for (const house of houses) {
      if (Math.random() > 0.045 * speed || puffs.length > 70) continue;
      puffs.push({
        x: house.x + house.chimney * house.width * 0.5,
        y: house.base - house.wall - house.roof * 1.04,
        vx: 0,
        age: 0,
        life: rand(150, 260),
        size: unit * rand(0.03, 0.05),
      });
    }
    for (let i = puffs.length - 1; i >= 0; i -= 1) {
      const puff = puffs[i]!;
      puff.age += speed;
      const at = cell(puff.x, puff.y);
      puff.vx += (options().wind * 0.55 * pace + gustX[at]! * 0.5 - puff.vx) * 0.03 * speed;
      puff.x += puff.vx * speed;
      puff.y -= (0.34 * pace - gustY[at]! * 0.3) * speed;
      if (puff.age >= puff.life) {
        puffs[i] = puffs[puffs.length - 1]!;
        puffs.pop();
      }
    }
  };

  const drawFlakes = (layer: FlakeLayer, index: number) => {
    const sprite = index === 3 || index === 0 ? soft : crisp;
    for (const flake of layer.flakes) {
      // Sprites fade out at their edge, so they are drawn larger than the flake.
      const size = flake.size * (index === 0 ? 1.9 : 1.35);
      ctx.globalAlpha = layer.alpha * (0.75 + 0.25 * Math.sin(flake.phase * 7));
      ctx.drawImage(sprite, flake.x - size / 2, flake.y - size / 2, size, size);
    }
  };

  const snowFill = (ledge: Ledge, from: number, to: number) => {
    const fill = ctx.createLinearGradient(0, from, 0, to);
    fill.addColorStop(0, ledge.top);
    fill.addColorStop(1, ledge.bottom);
    return fill;
  };
  const range = (ledge: Ledge, extra: number) =>
    snowFill(ledge, Math.min(...ledge.ys) - extra, Math.max(...ledge.ys) + extra * 2);
  const fills = {
    hill: range(hill, unit * 0.02),
    bank: range(bank, unit * 0.055),
    roofs: roofs.map((roof) => range(roof, unit * 0.01)),
  };

  const render = () => {
    const { lightColor } = options();
    if (lightColor !== lightName) {
      lightName = lightColor;
      lights = windowLight(village, w, h, dpr, parseColor(lightColor, DEFAULT_LIGHT));
    }
    syncCount();

    ctx.globalAlpha = 1;
    ctx.drawImage(village.back, 0, 0, w, h);
    drawFlakes(layers[0]!, 0);

    ctx.globalAlpha = 1;
    ctx.drawImage(village.middle, 0, 0, w, h);
    for (const puff of puffs) {
      const t = puff.age / puff.life;
      const size = puff.size * (1 + t * 3.6);
      ctx.globalAlpha = Math.min(1, t * 8) * (1 - t) ** 1.3 * 0.9;
      ctx.drawImage(smoke, puff.x - size / 2, puff.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = fills.hill;
    drawSnow(ctx, hill, unit * 0.004);

    ctx.drawImage(village.homes, 0, 0, w, h);
    ctx.drawImage(lights.panes, 0, 0, w, h);
    for (const [index, house] of houses.entries()) {
      ctx.fillStyle = fills.roofs[index]!;
      drawSnow(ctx, house.ledge, unit * 0.006);
    }
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.9 + 0.07 * Math.sin(time * 0.03) + 0.03 * Math.sin(time * 0.11);
    ctx.drawImage(lights.halos, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";

    drawFlakes(layers[1]!, 1);
    ctx.globalAlpha = 1;
    ctx.drawImage(village.front, 0, 0, w, h);
    ctx.fillStyle = fills.bank;
    drawSnow(ctx, bank, h * 0.3);
    // Hollows in the snow field, so the foreground is not one flat sheet.
    ctx.globalAlpha = 0.3;
    for (const [x, y, size] of HOLLOWS) {
      const top = h * (1 - y * 0.13);
      ctx.drawImage(shadow, (x - size / 2) * w, top, size * w, h * 0.1 * size * 2);
    }

    for (const flake of powder) {
      ctx.globalAlpha = 0.6 + 0.3 * Math.sin(flake.phase);
      ctx.drawImage(
        crisp,
        flake.x - flake.size / 2,
        flake.y - flake.size / 2,
        flake.size,
        flake.size,
      );
    }
    drawFlakes(layers[2]!, 2);
    drawFlakes(layers[3]!, 3);
    ctx.globalAlpha = 1;
  };

  const onMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    const pos = pointer(event);
    if (hand.active) {
      const vx = clamp((pos.x - hand.x) * 0.2, -4.6, 4.6);
      const vy = clamp((pos.y - hand.y) * 0.2, -3.4, 3.4);
      blowAt(pos.x, pos.y, vx, vy);
    }
    hand.x = pos.x;
    hand.y = pos.y;
    hand.active = true;
  };
  const onLeave = () => {
    hand.active = false;
  };

  const events = new AbortController();
  canvas.addEventListener("pointermove", onMove, { signal: events.signal });
  canvas.addEventListener("pointerleave", onLeave, { signal: events.signal });

  // A still picture never gets any deeper, so it starts with a good layer of snow.
  const start = still ? 2.6 : 1.5;
  for (const ledge of [hill, bank, ...roofs]) {
    for (let i = 0; i < ledge.snow.length; i += 1) ledge.snow[i] = ledge.snow[i]! * start;
  }

  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, nativeSpeed: true, warmup: 200 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** A winter village at night: snow falls in layers, settles on hills and roofs, and scatters in the wind of the pointer. */
export function Snowfall({
  density = 1,
  wind = 0.25,
  buildUp = 1,
  lightColor = DEFAULT_LIGHT,
  interactive = true,
  speed,
  ...rest
}: SnowfallProps) {
  const repaint = useRef<(() => void) | null>(null);
  const count = toNumber(density, 1, 0.2, 3);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props redraw a paused scene
  useEffect(() => repaint.current?.(), [count, lightColor]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupSnowfall}
      options={{
        density: count,
        wind: toNumber(wind, 0.25, -1, 1),
        buildUp: toNumber(buildUp, 1, 0, 4),
        lightColor,
        interactive: Boolean(interactive),
        speed: toNumber(speed, 1, 0, 4),
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={400}
      label="Snow falling on a small village on a winter night"
    />
  );
}
