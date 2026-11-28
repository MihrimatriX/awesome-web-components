"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { toNumber } from "../core/utils";

export interface LinesBeLiningProps extends CanvasEffectProps {
  /** How many lines spawn, as a multiplier (0.2–3). @default 1 */
  density?: number;
}

interface LinesOptions {
  density: number;
}

const PROPORTION = 12;
const MIN_HEIGHT = 2;
const MAX_HEIGHT = 15;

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
  options,
}) => {
  let frame = 0;
  const rects: Rect[] = [];
  const baseProb = Math.max(0.0002 * (h + w), 0.28);

  const createRect = (): Rect => {
    const height = Math.random() * (MAX_HEIGHT - MIN_HEIGHT) + MIN_HEIGHT;
    return {
      height,
      color: `hsla(${frame % 360}, 80%, 50%, ${
        (0.2 * (height - MIN_HEIGHT)) / (MAX_HEIGHT - MIN_HEIGHT) + 0.3
      })`,
      x: -height * PROPORTION,
      y: Math.random() * h - height / 2,
    };
  };

  const update = (render: boolean) => {
    frame += 0.4;
    const prob = Math.min(0.95, baseProb * options().density);
    let trial = 0;

    while (Math.random() < prob && trial < 5) {
      rects.push(createRect());
      trial += 1;
    }

    for (let i = 0; i < rects.length; i += 1) {
      const rect = rects[i]!;
      rect.x += rect.height / 2;
      if (render) {
        ctx.fillStyle = rect.color;
        ctx.fillRect(rect.x, rect.y, rect.height * PROPORTION, rect.height);
      }
      if (rect.x >= w) {
        rects.splice(i, 1);
        i -= 1;
      }
    }
  };

  // Fill the screen before the first visible frame.
  for (let i = 0; i < 850; i += 1) update(false);

  return loop(() => {
    ctx.fillStyle = "#222";
    ctx.fillRect(0, 0, w, h);
    update(true);
  });
};

/** A stream of colourful horizontal lines. */
export const LinesBeLining = forwardRef<HTMLDivElement, LinesBeLiningProps>(
  function LinesBeLining({ density = 1, ...rest }, ref) {
    return (
      <CanvasHost
        {...rest}
        ref={ref}
        setup={setupLines}
        options={{ density: toNumber(density, 1, 0.2, 3) }}
        defaultHeight={320}
        label="Colourful horizontal line stream"
      />
    );
  },
);
