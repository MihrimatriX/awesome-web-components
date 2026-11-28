"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { TAU, toNumber } from "../core/utils";

export interface StarfieldProps extends CanvasEffectProps {
  /** Star count multiplier (0.2–3). The base count already follows the box width. Rebuilds the scene when changed. @default 1 */
  density?: number;
}

interface StarfieldOptions {
  density: number;
}

interface Star {
  x: number;
  y: number;
  offset: number;
  orbit: number;
  radius: number;
}

const setupStarfield: CanvasSetup<StarfieldOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  density: budget,
  options,
}) => {
  let frameCount = 0;
  const base = Math.min(1000, Math.max(180, Math.floor(w)));
  const count = Math.round(base * options().density * Math.max(0.6, budget));
  const originX = w / 2;
  const originY = h / 2;

  const stars: Star[] = Array.from({ length: count }, () => ({
    x: 0,
    y: 0,
    offset: Math.random() * 360,
    orbit: (Math.random() + 0.01) * Math.max(w, h),
    radius: Math.random() * 1.45,
  }));

  return loop(() => {
    frameCount += 1;
    ctx.fillStyle = "#181818";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(240,240,240,0.9)";

    for (const star of stars) {
      const rad =
        (frameCount * (1 / (star.orbit * 2 + star.offset)) + star.offset) % TAU;
      star.x = originX + Math.cos(rad) * (star.orbit * 2);
      star.y = originY + Math.sin(rad) * star.orbit;

      if (star.radius < 0.14) continue;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, TAU);
      ctx.fill();
    }
  });
};

/** A slowly orbiting field of stars. */
export const Starfield = forwardRef<HTMLDivElement, StarfieldProps>(
  function Starfield({ density = 1, ...rest }, ref) {
    const value = toNumber(density, 1, 0.2, 3);
    return (
      <CanvasHost
        {...rest}
        ref={ref}
        setup={setupStarfield}
        resetKey={String(value)}
        options={{ density: value }}
        defaultHeight={340}
        label="Orbital starfield animation"
      />
    );
  },
);
