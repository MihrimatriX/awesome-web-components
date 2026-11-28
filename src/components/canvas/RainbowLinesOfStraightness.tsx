"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { TAU, toInt } from "../core/utils";

export interface RainbowLinesOfStraightnessProps extends CanvasEffectProps {
  /** Most branches alive at once, scaled by the quality budget. @default 110 */
  maxLines?: number;
}

interface StraightnessOptions {
  maxLines: number;
}

const MIN_DIST = 10;
const MAX_DIST = 30;
const INITIAL_WIDTH = 10;
const INITIAL_LINES = 4;
const STEP = 5;
const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
  [0.7, 0.7],
  [0.7, -0.7],
  [-0.7, 0.7],
  [-0.7, -0.7],
];

interface Heading {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
}

interface Line extends Heading {
  dist: number;
}

const setupStraightness: CanvasSetup<StraightnessOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  density,
  options,
}) => {
  let frame = 0;
  let timeSinceLast = 0;
  const lines: Line[] = [];
  const starter: Heading = { x: w / 2, y: h / 2, vx: 0, vy: 0, width: INITIAL_WIDTH };
  const maxLines = () => Math.max(8, Math.round(options().maxLines * density));
  const getColor = (x: number) => `hsl(${(x / w) * 360 + frame}, 80%, 50%)`;

  const createLine = (parent: Heading): Line => {
    let dir: readonly [number, number];
    // Never continue straight on or turn straight back.
    do {
      dir = DIRECTIONS[(Math.random() * DIRECTIONS.length) | 0]!;
    } while (
      (dir[0] * STEP === -parent.vx && dir[1] * STEP === -parent.vy) ||
      (dir[0] * STEP === parent.vx && dir[1] * STEP === parent.vy)
    );

    return {
      x: parent.x | 0,
      y: parent.y | 0,
      width: parent.width / 1.25,
      vx: dir[0] * STEP,
      vy: dir[1] * STEP,
      dist: Math.random() * (MAX_DIST - MIN_DIST) + MIN_DIST,
    };
  };

  const stepLine = (line: Line): boolean => {
    let dead = false;
    const prevX = line.x;
    const prevY = line.y;

    line.x += line.vx;
    line.y += line.vy;
    line.dist -= 1;

    if (line.x < 0 || line.x > w || line.y < 0 || line.y > h) dead = true;

    if (line.dist <= 0 && line.width > 1) {
      const max = maxLines();
      line.dist = Math.random() * (MAX_DIST - MIN_DIST) + MIN_DIST;
      if (lines.length < max) lines.push(createLine(line));
      if (lines.length < max && Math.random() < 0.5) lines.push(createLine(line));
      if (Math.random() < 0.2) dead = true;
    }

    ctx.strokeStyle = ctx.shadowColor = getColor(line.x);
    ctx.beginPath();
    ctx.lineWidth = line.width;
    ctx.moveTo(line.x, line.y);
    ctx.lineTo(prevX, prevY);
    ctx.stroke();

    return dead;
  };

  for (let i = 0; i < INITIAL_LINES; i += 1) lines.push(createLine(starter));
  ctx.fillStyle = "#222";
  ctx.fillRect(0, 0, w, h);

  const drawFrame = () => {
    frame += 1;

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(0,0,0,.02)";
    ctx.fillRect(0, 0, w, h);
    ctx.shadowBlur = 0.5;

    for (let i = 0; i < lines.length; i += 1) {
      if (stepLine(lines[i]!)) {
        lines.splice(i, 1);
        i -= 1;
      }
    }

    timeSinceLast += 1;

    if (lines.length < maxLines() && timeSinceLast > 10 && Math.random() < 0.5) {
      timeSinceLast = 0;
      lines.push(createLine(starter));
      ctx.fillStyle = ctx.shadowColor = getColor(starter.x);
      ctx.beginPath();
      ctx.arc(starter.x, starter.y, INITIAL_WIDTH, 0, TAU);
      ctx.fill();
    }
  };

  for (let i = 0; i < 42; i += 1) drawFrame();
  return loop(drawFrame);
};

/** Rainbow lines that branch at right and diagonal angles from the centre. */
export const RainbowLinesOfStraightness = forwardRef<
  HTMLDivElement,
  RainbowLinesOfStraightnessProps
>(function RainbowLinesOfStraightness({ maxLines = 110, ...rest }, ref) {
  return (
    <CanvasHost
      {...rest}
      ref={ref}
      setup={setupStraightness}
      options={{ maxLines: toInt(maxLines, 110, 8, 600) }}
      defaultHeight={340}
      label="Branching rainbow straight lines"
    />
  );
});
