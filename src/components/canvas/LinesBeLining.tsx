"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { rand, toNumber } from "../core/utils";

export interface LinesBeLiningProps extends CanvasEffectProps {
  /** How many lines spawn, as a multiplier (0.2–3). The base rate follows the box height. @default 1 */
  density?: number;
}

interface LinesOptions {
  density: number;
}

const PROPORTION = 12;
const MIN_HEIGHT = 2;
const MAX_HEIGHT = 15;
/** Lines spawned per step for every pixel of box height, so tall and flat boxes look alike. */
const SPAWN_PER_PIXEL = 0.42 / 320;

interface Rect {
  height: number;
  color: string;
  x: number;
  y: number;
}

const setupLines: CanvasSetup<LinesOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  scale,
  options,
}) => {
  let frame = 0;
  const rects: Rect[] = [];
  const minHeight = MIN_HEIGHT * scale;
  const maxHeight = MAX_HEIGHT * scale;

  const spawn = (age: number) => {
    // Smaller lines cover less, so small boxes spawn proportionally more of them.
    let due = (SPAWN_PER_PIXEL * h * options().density) / scale;
    while (Math.random() < due) {
      due -= 1;
      const height = rand(minHeight, maxHeight);
      const x = -height * PROPORTION + (age * height) / 2;
      if (x >= w) continue;
      const alpha = 0.3 + (0.2 * (height - minHeight)) / (maxHeight - minHeight);
      rects.push({
        height,
        color: `hsla(${Math.floor(frame % 360)}, 80%, 50%, ${alpha.toFixed(2)})`,
        x,
        y: Math.random() * h - height / 2,
      });
    }
  };

  const step = () => {
    frame += 0.4;
    spawn(0);

    // Compact in place: lines that left the box are dropped without shifting the array.
    let kept = 0;
    for (const rect of rects) {
      rect.x += rect.height / 2;
      if (rect.x < w) rects[kept++] = rect;
    }
    rects.length = kept;
  };

  // Fill the box before the first visible frame, as if the stream had always been running.
  for (let age = Math.ceil((w * 2) / minHeight) + PROPORTION * 2; age > 0; age -= 1) {
    frame += 0.4;
    spawn(age);
  }

  return loop(step, {
    render: () => {
      ctx.fillStyle = "#222";
      ctx.fillRect(0, 0, w, h);
      for (const rect of rects) {
        ctx.fillStyle = rect.color;
        ctx.fillRect(rect.x, rect.y, rect.height * PROPORTION, rect.height);
      }
    },
  });
};

/** A stream of colourful horizontal lines. */
export function LinesBeLining({ density = 1, ...rest }: LinesBeLiningProps) {
  return (
    <CanvasHost
      {...rest}
      setup={setupLines}
      options={{ density: toNumber(density, 1, 0.2, 3) }}
      defaultHeight={320}
      label="Colourful horizontal line stream"
    />
  );
}
