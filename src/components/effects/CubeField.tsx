"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";

export interface CubeFieldProps extends CanvasEffectProps, InteractiveProps {
  /** Colours a cube can turn into when it rises. @default ["#ff2f55", "#8a2be2", "#2563ff", "#ff6a3d", "#12b5e5"] */
  colors?: readonly string[];
  /** Colour of the cubes at rest. @default "#ffffff" */
  cubeColor?: string;
  /**
   * Width of a cube in pixels for a medium box; it shrinks and grows with the box, and a
   * large box never gets more than about 700 cubes. @default 76
   */
  cubeSize?: number;
  /** How many cubes around the pointer rise with it. @default 2.2 */
  reach?: number;
  /** Cubes per second that pop up on their own. @default 6 */
  popRate?: number;
}

interface CubeFieldOptions {
  colors: readonly string[];
  cubeColor: string;
  reach: number;
  popRate: number;
  interactive: boolean;
  cubeSize: number;
  /** Filled in by the scene: draws the current frame again. */
  redraw: RefObject<(() => void) | null>;
}

interface Cube {
  x: number;
  y: number;
  /** 0 flat in the floor, 1 a whole cube above it. */
  rise: number;
  color: number;
  /** Steps a spontaneous pop still holds the cube up. */
  hold: number;
  peak: number;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
}

const DEFAULT_COLORS = ["#ff2f55", "#8a2be2", "#2563ff", "#ff6a3d", "#12b5e5"];
const RIPPLE_STEPS = 70;
/** Every cube is painted again in each frame, so a big box gets larger cubes, not more. */
const MAX_CUBES = 700;
/** Part of its cell a cube fills; the rest is the dark slit between cubes. */
const FILL = 0.77;

const setupCubeField: CanvasSetup<CubeFieldOptions> = ({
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
  // Half width / half height of a cell, and the height of a cube, in an isometric view.
  const a = Math.max(
    (options().cubeSize * scale) / 2,
    // One cell covers 2a x 0.56a of the box.
    Math.sqrt((w * h) / (MAX_CUBES * 1.12)),
  );
  const b = a * 0.56;
  const tall = a * 1.16;
  const fa = a * FILL;
  const fb = b * FILL;

  const cols = Math.ceil(w / (2 * a)) + 2;
  const rows = Math.ceil((h + tall * 1.4) / b) + 3;
  const originX = (w - (cols - 1) * 2 * a) / 2 - a / 2;
  const originY = -b * 1.5;

  const randomColor = () => Math.floor(Math.random() * 997);
  const cubes: Cube[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      // A few cubes start half raised, so the first (or only) frame is a finished picture.
      const raised = Math.random() < 0.1;
      cubes.push({
        x: originX + (col * 2 + (row % 2)) * a,
        y: originY + row * b,
        rise: raised ? 0.25 + Math.random() * 0.75 : 0,
        color: randomColor(),
        hold: 0,
        peak: 1,
      });
    }
  }

  const riseAt = (row: number, col: number) =>
    row < rows && col >= 0 && col < cols ? cubes[row * cols + col]!.rise : 0;

  const topPath = (target: CanvasRenderingContext2D, y: number) => {
    target.beginPath();
    target.moveTo(0, y - fb);
    target.lineTo(fa, y);
    target.lineTo(0, y + fb);
    target.lineTo(-fa, y);
    target.closePath();
  };
  const sidePath = (target: CanvasRenderingContext2D, y: number, side: 1 | -1) => {
    target.beginPath();
    target.moveTo(0, y + fb);
    target.lineTo(side * fa, y);
    target.lineTo(side * fa, tall);
    target.lineTo(0, tall + fb);
    target.closePath();
  };

  // Light falls from the upper left. The shading is laid over the colour, so any CSS
  // colour works without being parsed.
  const sideShade = (side: 1 | -1) => {
    const shade = ctx.createLinearGradient(0, -tall, 0, tall * 0.9);
    const [top, seam, floor] = side < 0 ? [0.04, 0.09, 0.46] : [0.26, 0.37, 0.66];
    shade.addColorStop(0, `rgba(24, 28, 72, ${top})`);
    shade.addColorStop(0.62, `rgba(24, 28, 72, ${seam})`);
    shade.addColorStop(1, `rgba(16, 18, 48, ${floor})`);
    return shade;
  };
  const leftShade = sideShade(-1);
  const rightShade = sideShade(1);
  const topShine = ctx.createLinearGradient(-fa, 0, fa, 0);
  topShine.addColorStop(0, "rgba(255, 255, 255, .3)");
  topShine.addColorStop(0.6, "rgba(255, 255, 255, 0)");
  topShine.addColorStop(1, "rgba(24, 28, 72, .1)");

  const drawCube = (
    target: CanvasRenderingContext2D,
    rise: number,
    base: string,
    color: string,
    mix: number,
  ) => {
    const y = -rise * tall;
    const paint = (shade: CanvasGradient) => {
      target.fillStyle = base;
      target.fill();
      if (mix > 0) {
        target.globalAlpha = mix;
        target.fillStyle = color;
        target.fill();
        target.globalAlpha = 1;
      }
      target.fillStyle = shade;
      target.fill();
    };
    sidePath(target, y, -1);
    paint(leftShade);
    sidePath(target, y, 1);
    paint(rightShade);
    topPath(target, y);
    paint(topShine);

    target.strokeStyle = "rgba(255, 255, 255, .6)";
    target.beginPath();
    target.moveTo(-fa, y);
    target.lineTo(0, y + fb);
    target.lineTo(fa, y);
    target.stroke();
  };

  // Evening light over the whole floor: bright at the top left, cooler towards the corner.
  const dusk = ctx.createLinearGradient(w * 0.2, 0, w * 0.5 + h * 0.6, h * 1.1);
  dusk.addColorStop(0, "rgba(64, 60, 160, 0)");
  dusk.addColorStop(1, "rgba(64, 60, 160, .13)");

  // Most cubes lie still: they are stamped from one picture.
  const stamp = document.createElement("canvas");
  const pad = 2;
  const stampW = 2 * fa + pad * 2;
  const stampH = tall + 2 * fb + pad * 2;
  let stampColor = "";
  const buildStamp = (color: string) => {
    stampColor = color;
    stamp.width = Math.ceil(stampW * dpr);
    stamp.height = Math.ceil(stampH * dpr);
    const target = stamp.getContext("2d");
    if (!target) return;
    target.setTransform(dpr, 0, 0, dpr, (fa + pad) * dpr, (fb + pad) * dpr);
    target.lineWidth = Math.max(0.6, a * 0.03);
    drawCube(target, 0, color, color, 0);
  };

  /** The shadow of a taller cube in front on the left, `length` cells long, on the top face at x, y. */
  const drawShadow = (x: number, y: number, length: number) => {
    const reach = clamp(length, 0, 1);
    ctx.fillStyle = "rgba(34, 32, 96, .2)";
    ctx.beginPath();
    ctx.moveTo(x - fa, y);
    ctx.lineTo(x, y + fb);
    ctx.lineTo(x + fa * reach, y + fb - fb * reach);
    ctx.lineTo(x - fa + fa * reach, y - fb * reach);
    ctx.closePath();
    ctx.fill();
  };

  let tick = 0;
  let pointerAt: { x: number; y: number } | null = null;
  const ripples: Ripple[] = [];

  /** Distance on the floor, in cells. */
  const cellsBetween = (cube: Cube, x: number, y: number) => {
    const dx = (cube.x - x) / a;
    const dy = (cube.y - y) / b;
    return Math.hypot((dx + dy) / 2, (dy - dx) / 2);
  };

  const step = () => {
    tick += 1;
    const { interactive, reach, popRate } = options();
    const pops = (popRate / 60) * (cubes.length / 260);
    if (Math.random() < pops) {
      const cube = cubes[Math.floor(Math.random() * cubes.length)]!;
      if (cube.rise < 0.05) {
        cube.hold = 26 + Math.random() * 40;
        cube.peak = 0.55 + Math.random() * 0.6;
      }
    }

    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      ripples[i]!.age += 1;
      if (ripples[i]!.age > RIPPLE_STEPS) ripples.splice(i, 1);
    }

    for (const cube of cubes) {
      let target = 0;
      if (cube.hold > 0) {
        cube.hold -= 1;
        target = cube.peak;
      }
      if (interactive && pointerAt) {
        const near = 1 - cellsBetween(cube, pointerAt.x, pointerAt.y) / (reach + 0.5);
        if (near > 0) target = Math.max(target, near * near * (3 - 2 * near) * 1.4);
      }
      for (const ripple of ripples) {
        const ring = ripple.age * 0.17;
        const near = 1 - Math.abs(cellsBetween(cube, ripple.x, ripple.y) - ring) / 1.1;
        if (near > 0) target = Math.max(target, near * (1 - ripple.age / RIPPLE_STEPS) * 1.15);
      }

      if (target > 0 && cube.rise < 0.02) cube.color = randomColor();
      // Up at once, back down slowly.
      cube.rise += (target - cube.rise) * (target > cube.rise ? 0.17 : 0.03);
      if (target === 0) cube.rise = Math.max(0, cube.rise - 0.0016);
    }
  };

  const render = () => {
    const { colors, cubeColor } = options();
    if (cubeColor !== stampColor) buildStamp(cubeColor);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = cubeColor;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(16, 18, 48, .7)";
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = Math.max(0.6, a * 0.03);
    const drawnW = stamp.width / dpr;
    const drawnH = stamp.height / dpr;

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const cube = cubes[row * cols + col]!;
        // The whole floor breathes a little, which keeps it alive when nothing else moves.
        const sway = Math.sin(tick * 0.022 + cube.x / (a * 3.4) - cube.y / (a * 2.1)) * tall * 0.07;
        const y = cube.y - sway;
        if (cube.rise === 0) {
          ctx.drawImage(stamp, cube.x - fa - pad, y - fb - pad, drawnW, drawnH);
        } else {
          ctx.setTransform(dpr, 0, 0, dpr, cube.x * dpr, y * dpr);
          const color = colors[cube.color % colors.length]!;
          drawCube(ctx, cube.rise, cubeColor, color, clamp(cube.rise * 3.6, 0, 1));
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        const first = riseAt(row + 1, row % 2 ? col : col - 1) - cube.rise;
        const second = riseAt(row + 2, col - 1) - cube.rise;
        const shadow = Math.max(first * 1.3, second * 1.3 - 1);
        if (shadow > 0.02) drawShadow(cube.x, y - cube.rise * tall, shadow);
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, w, h);
  };

  const onPointer = (event: PointerEvent) => {
    if (options().interactive) pointerAt = pointer(event);
  };
  const onPointerDown = (event: PointerEvent) => {
    if (!options().interactive) return;
    pointerAt = pointer(event);
    if (ripples.length < 4) ripples.push({ ...pointerAt, age: 0 });
  };
  const onPointerEnd = () => {
    pointerAt = null;
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerdown", onPointerDown, { signal });
  canvas.addEventListener("pointerleave", onPointerEnd, { signal });
  canvas.addEventListener("pointercancel", onPointerEnd, { signal });

  const stop = loop(step, { render, warmup: 0 });
  const { redraw } = options();
  redraw.current = render;

  return () => {
    stop();
    redraw.current = null;
    events.abort();
  };
};

/** An isometric floor of white cubes that rise and turn vivid under the pointer. */
export function CubeField({
  colors = DEFAULT_COLORS,
  cubeColor = "#ffffff",
  cubeSize = 76,
  reach = 2.2,
  popRate = 6,
  interactive = true,
  ...rest
}: CubeFieldProps) {
  const size = toNumber(cubeSize, 76, 24, 160);
  const redraw = useRef<(() => void) | null>(null);
  const colorsKey = [cubeColor, ...colors].join("|");

  // While paused no frame would pick up new colours.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key stands for the colours
  useEffect(() => redraw.current?.(), [colorsKey]);

  return (
    <CanvasHost
      {...rest}
      setup={setupCubeField}
      resetKey={String(size)}
      options={{
        colors: colors.length > 0 ? colors : DEFAULT_COLORS,
        cubeColor,
        cubeSize: size,
        reach: toNumber(reach, 2.2, 0.5, 8),
        popRate: toNumber(popRate, 6, 0, 40),
        interactive: Boolean(interactive),
        redraw,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={400}
      label="A floor of white cubes that rise in colour"
    />
  );
}
