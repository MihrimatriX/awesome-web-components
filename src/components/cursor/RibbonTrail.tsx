"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";

export interface RibbonTrailProps extends CanvasEffectProps, InteractiveProps {
  /** Gradient across the ribbon, left to right. @default ["#22d3ee", "#818cf8", "#e879f9", "#fb7185", "#fbbf24", "#34d399"] */
  colors?: string[];
  /** Size of a grid cell in px. Each column carries one strip. @default 24 */
  cellSize?: number;
  /** Strip thickness in px. @default 4 */
  thickness?: number;
  /** How much later each column reacts than the one nearer to the pointer, in milliseconds. @default 30 */
  stagger?: number;
  /** Strength of the light around moving strips; 0 turns it off. @default 1 */
  glow?: number;
  /** Colour behind the grid. @default "#0b0c11" */
  background?: string;
}

interface RibbonOptions {
  colors: string[];
  cellSize: number;
  thickness: number;
  stagger: number;
  glow: number;
  interactive: boolean;
  background: string;
  /** Filled in by the scene, so a still component can show changed props. */
  repaint: RefObject<(() => void) | null>;
}

interface Strip {
  y: number;
  velocity: number;
  /** 0–1, rises with speed and dies down slowly. */
  light: number;
}

const DEFAULT_BACKGROUND = "#0b0c11";
const DEFAULT_COLORS = ["#22d3ee", "#818cf8", "#e879f9", "#fb7185", "#fbbf24", "#34d399"];
/** Steps of pointer heights kept: the longest delay a column can have. */
const HISTORY = 512;
const TINTS = 48;
const GLOW_SIZE = 64;
/** Fading afterimages behind every strip: how many steps ago, and how strong. */
const ECHOES = [
  { ago: 15, alpha: 0.1 },
  { ago: 10, alpha: 0.2 },
  { ago: 5, alpha: 0.38 },
] as const;
const PAST = 16;
/** Shades of white that moving strips heat up to. Few, so each is one path. */
const HEAT_SHADES = 6;

const surface = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  return { canvas, ctx: canvas.getContext("2d") };
};

/** Samples the gradient once, so any CSS colour works and frames build no colour strings. */
function createTints(colors: string[]) {
  const { ctx } = surface(TINTS, 1);
  const tints: Array<[number, number, number]> = [];
  if (!ctx) return tints;
  const gradient = ctx.createLinearGradient(0, 0, TINTS, 0);
  // addColorStop throws on a colour it cannot read, e.g. one that is still being typed.
  const readable = colors.filter((color) => CSS.supports("color", color));
  const stops = readable.length > 0 ? readable : DEFAULT_COLORS;
  stops.forEach((color, index) => {
    gradient.addColorStop(stops.length > 1 ? index / (stops.length - 1) : 0, color);
  });
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, TINTS, 1);
  const { data } = ctx.getImageData(0, 0, TINTS, 1);
  for (let i = 0; i < TINTS; i += 1) {
    tints.push([data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!]);
  }
  return tints;
}

/** Whether a colour is light, so the grid and the glow can be drawn to show up on it. */
function isLight(color: string): boolean {
  const { ctx } = surface(1, 1);
  if (!ctx) return false;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [red, green, blue] = ctx.getImageData(0, 0, 1, 1).data;
  return red! * 0.3 + green! * 0.59 + blue! * 0.11 > 140;
}

function createGlow(tint: string): HTMLCanvasElement {
  const { canvas, ctx } = surface(GLOW_SIZE, GLOW_SIZE);
  if (!ctx) return canvas;
  const half = GLOW_SIZE / 2;
  const fade = ctx.createRadialGradient(half, half, 0, half, half, half);
  for (let i = 0; i <= 8; i += 1) fade.addColorStop(i / 8, `rgba(0,0,0,${(1 - i / 8) ** 2.2})`);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  return canvas;
}

const setupRibbon: CanvasSetup<RibbonOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  options,
  pointer,
}) => {
  const columns = Math.max(4, Math.round(w / options().cellSize));
  const cellW = w / columns;
  const rows = Math.max(3, Math.round(h / cellW));
  const cellH = h / rows;

  const strips: Strip[] = Array.from({ length: columns }, () => ({
    y: h / 2,
    velocity: 0,
    light: 0,
  }));
  /** Afterglow of every grid cell, column by column. */
  const heat = new Float32Array(columns * rows);
  /** The same as a tiny picture, one pixel per cell, scaled up when it is drawn. */
  const heatMap = surface(columns, rows);
  const heatPixels = heatMap.ctx?.createImageData(columns, rows);
  const past = new Float32Array(columns * PAST).fill(h / 2);
  let pastAt = 0;
  const heights = new Float32Array(HISTORY).fill(h / 2);
  let now = 0;
  const source = { x: w * 0.3, y: h / 2 };
  const goal = { x: w * 0.3, y: h / 2 };
  let clock = 60;
  let following = false;
  let idleFor = 1000;
  let breath = 0;
  const swell = Math.min(cellH * 0.75, h * 0.07);

  let gridFor = "";
  let grid: HTMLCanvasElement | null = null;
  let tintsFor = "";
  let rgb: ReturnType<typeof createTints> = [];
  let light = false;
  let glows: HTMLCanvasElement[] = [];
  let ribbon: CanvasGradient | null = null;

  const drawGrid = (wanted: string) => {
    const background = CSS.supports("color", wanted) ? wanted : DEFAULT_BACKGROUND;
    light = isLight(background);
    const ink = light ? "0,0,0" : "255,255,255";
    const layer = surface(canvas.width, canvas.height);
    const g = layer.ctx;
    grid = layer.canvas;
    if (!g) return;
    g.fillStyle = background;
    g.fillRect(0, 0, canvas.width, canvas.height);
    const line = Math.max(1, Math.round(dpr));
    // Whole device pixels: a line between two pixels would look thicker than its neighbours.
    for (let i = 1; i < columns; i += 1) {
      g.fillStyle = `rgba(${ink},${i % 4 === 0 ? 0.1 : 0.05})`;
      g.fillRect(Math.round(i * cellW * dpr), 0, line, canvas.height);
    }
    for (let i = 1; i < rows; i += 1) {
      g.fillStyle = `rgba(${ink},${i % 4 === 0 ? 0.1 : 0.05})`;
      g.fillRect(0, Math.round(i * cellH * dpr), canvas.width, line);
    }
    const shade = g.createRadialGradient(
      canvas.width / 2,
      canvas.height / 2,
      Math.min(canvas.width, canvas.height) * 0.3,
      canvas.width / 2,
      canvas.height / 2,
      Math.hypot(canvas.width, canvas.height) / 2,
    );
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(1, light ? "rgba(0,0,0,.1)" : "rgba(0,0,0,.45)");
    g.fillStyle = shade;
    g.fillRect(0, 0, canvas.width, canvas.height);
  };

  const onMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    Object.assign(goal, pointer(event));
    following = true;
  };
  const onLeave = () => {
    if (following) idleFor = 0;
    following = false;
  };
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onMove, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  const step = () => {
    const { stagger, interactive } = options();
    if (following && interactive) {
      source.x += (goal.x - source.x) * 0.3;
      source.y += (goal.y - source.y) * 0.5;
    } else {
      idleFor += 1;
      if (idleFor > 40) {
        clock += 1;
        const sway = Math.sin(clock * 0.05) * 0.62 + Math.sin(clock * 0.031 + 1.1) * 0.38;
        const ease = Math.min(0.2, 0.02 + (idleFor - 40) * 0.002);
        source.x += (w * (0.5 + Math.sin(clock * 0.009) * 0.38) - source.x) * ease;
        source.y += (h * (0.5 + sway * 0.38) - source.y) * ease;
      }
    }
    now = (now + 1) % HISTORY;
    pastAt = (pastAt + 1) % PAST;
    breath += 0.045;
    heights[now] = source.y;

    const delay = (stagger * 60) / 1000;
    const from = source.x / cellW - 0.5;
    for (let i = 0; i < columns; i += 1) {
      const strip = strips[i]!;
      const ago = Math.min(HISTORY - 2, Math.abs(i - from) * delay);
      const whole = Math.floor(ago);
      const newer = heights[(now - whole + HISTORY) % HISTORY]!;
      const older = heights[(now - whole - 1 + HISTORY) % HISTORY]!;
      // The ribbon keeps waving under a pointer that rests. Rounded at the pointer's column,
      // where the two halves of the wave would otherwise meet in a sharp bend.
      const away = Math.hypot(i - from, 2.5);
      const ripple = Math.sin(breath - away * 0.42) * swell * Math.min(1, away / 9);
      const target = newer + (older - newer) * (ago - whole) + ripple;

      strip.velocity = (strip.velocity + (target - strip.y) * 0.11) * 0.74;
      const before = strip.y;
      past[i * PAST + pastAt] = before;
      strip.y += strip.velocity;
      const speed = Math.min(1, Math.abs(strip.velocity) / (cellH * 0.32));
      strip.light = Math.max(speed, strip.light * 0.94);

      if (speed > 0.12) {
        const top = clamp(Math.floor(Math.min(before, strip.y) / cellH), 0, rows - 1);
        const bottom = clamp(Math.floor(Math.max(before, strip.y) / cellH), 0, rows - 1);
        for (let row = top; row <= bottom; row += 1) {
          const cell = i * rows + row;
          heat[cell] = Math.max(heat[cell]!, 0.3 + speed * 0.7);
        }
      }
    }
    for (let i = 0; i < heat.length; i += 1) heat[i] = heat[i]! * 0.945;
  };

  const render = () => {
    const { colors, thickness, glow, background } = options();
    if (background !== gridFor) {
      gridFor = background;
      drawGrid(background);
    }
    const key = colors.join("|");
    if (key !== tintsFor) {
      tintsFor = key;
      rgb = createTints(colors);
      const tints = rgb.map((tint) => `rgb(${tint.join(",")})`);
      glows = tints.map(createGlow);
      ribbon = ctx.createLinearGradient(0, 0, w, 0);
      for (let i = 0; i < TINTS; i += 1) ribbon.addColorStop(i / (TINTS - 1), tints[i]!);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (grid) ctx.drawImage(grid, 0, 0, w, h);

    const tintAt = (column: number) =>
      Math.round((column / Math.max(1, columns - 1)) * (TINTS - 1));
    // Adding light shows nothing on a wall that is light already.
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";

    if (glow > 0) {
      if (heatMap.ctx && heatPixels) {
        for (let i = 0; i < columns; i += 1) {
          const tint = rgb[tintAt(i)]!;
          for (let row = 0; row < rows; row += 1) {
            const value = heat[i * rows + row]!;
            const pixel = (row * columns + i) * 4;
            heatPixels.data[pixel] = tint[0];
            heatPixels.data[pixel + 1] = tint[1];
            heatPixels.data[pixel + 2] = tint[2];
            heatPixels.data[pixel + 3] = Math.min(1, value * value * 0.3 * glow) * 255;
          }
        }
        heatMap.ctx.putImageData(heatPixels, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(heatMap.canvas, 0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
      }
      for (let i = 0; i < columns; i += 1) {
        const strip = strips[i]!;
        const reachX = cellW * 1.5;
        const reachY = cellW * 1.1 + Math.abs(strip.velocity) * 1.6;
        // Trails behind the strip rather than around it.
        const behind = strip.y - strip.velocity * 0.7;
        ctx.globalAlpha = Math.min(1, (0.2 + strip.light * 0.6) * glow);
        ctx.drawImage(
          glows[tintAt(i)]!,
          (i + 0.5) * cellW - reachX,
          behind - reachY,
          reachX * 2,
          reachY * 2,
        );
      }
    }

    ctx.globalCompositeOperation = "source-over";
    const space = Math.min(4, cellW * 0.16);
    const thick = Math.min(thickness, cellH);
    const bar = (i: number, y: number) =>
      ctx.roundRect(i * cellW + space / 2, y - thick / 2, cellW - space, thick, thick / 2);

    if (ribbon) ctx.fillStyle = ribbon;
    for (const { ago, alpha } of ECHOES) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < columns; i += 1) {
        bar(i, past[i * PAST + ((pastAt - ago + PAST) % PAST)]!);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = 0; i < columns; i += 1) bar(i, strips[i]!.y);
    ctx.fill();

    ctx.fillStyle = light ? "#000" : "#fff";
    const most = (light ? 0.25 : 0.6) * Math.min(1, glow);
    for (let shade = 1; shade <= HEAT_SHADES && most > 0; shade += 1) {
      ctx.globalAlpha = (shade / HEAT_SHADES) * most;
      ctx.beginPath();
      for (let i = 0; i < columns; i += 1) {
        if (Math.round(strips[i]!.light * HEAT_SHADES) === shade) bar(i, strips[i]!.y);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: 200 });

  return () => {
    stop();
    events.abort();
    if (repaint.current === render) repaint.current = null;
  };
};

/** A fine grid with one glowing strip per column, chasing the pointer as a broken, waving ribbon. */
export function RibbonTrail({
  colors = DEFAULT_COLORS,
  cellSize = 24,
  thickness = 4,
  stagger = 30,
  glow = 1,
  background = DEFAULT_BACKGROUND,
  interactive = true,
  ...rest
}: RibbonTrailProps) {
  const repaint = useRef<(() => void) | null>(null);
  const options: RibbonOptions = {
    colors: colors.length > 0 ? colors : DEFAULT_COLORS,
    cellSize: toNumber(cellSize, 24, 8, 160),
    thickness: toNumber(thickness, 4, 1, 60),
    stagger: toNumber(stagger, 30, 0, 200),
    glow: toNumber(glow, 1, 0, 3),
    interactive: Boolean(interactive),
    background,
    repaint,
  };
  const look = [options.thickness, options.glow, background, ...options.colors].join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: a paused canvas has no loop to pick these up
  useEffect(() => {
    repaint.current?.();
  }, [look]);

  return (
    <CanvasHost
      {...rest}
      setup={setupRibbon}
      options={options}
      resetKey={String(options.cellSize)}
      followsPointer={options.interactive}
      defaultHeight={360}
      label="A ribbon of coloured strips waving after the pointer"
    />
  );
}
