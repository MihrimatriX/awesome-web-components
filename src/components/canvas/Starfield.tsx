"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { rand, TAU, toNumber } from "../core/utils";

export interface StarfieldProps extends CanvasEffectProps {
  /** Star count multiplier (0.2–3). The base count already follows the box area. Rebuilds the scene when changed. @default 1 */
  density?: number;
}

interface StarfieldOptions {
  density: number;
}

interface Star {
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
  const originX = w / 2;
  const originY = h / 2;
  // Orbits are twice as wide as they are tall. This is the one that reaches the corners;
  // anything beyond it would never be on screen.
  const farthestOrbit = Math.hypot(w / 4, h / 2);
  const base = Math.min(1000, 110 + (w * h) / 2000);
  const count = Math.round(base * options().density * Math.max(0.6, budget));

  const stars: Star[] = Array.from({ length: count }, () => ({
    offset: Math.random() * 360,
    orbit: (Math.random() + 0.01) * farthestOrbit,
    radius: rand(0.2, 1.45),
  }));

  return loop(
    () => {
      frameCount += 1;
    },
    {
      render: () => {
        ctx.fillStyle = "#181818";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(240,240,240,0.9)";

        for (const { offset, orbit, radius } of stars) {
          const rad = frameCount / (orbit * 2 + offset) + offset;
          const x = originX + Math.cos(rad) * orbit * 2;
          const y = originY + Math.sin(rad) * orbit;
          if (x < -2 || x > w + 2 || y < -2 || y > h + 2) continue;

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, TAU);
          ctx.fill();
        }
      },
    },
  );
};

/** A slowly orbiting field of stars. */
export function Starfield({ density = 1, ...rest }: StarfieldProps) {
  const value = toNumber(density, 1, 0.2, 3);
  return (
    <CanvasHost
      {...rest}
      setup={setupStarfield}
      resetKey={String(value)}
      options={{ density: value }}
      defaultHeight={340}
      label="Orbital starfield animation"
    />
  );
}
