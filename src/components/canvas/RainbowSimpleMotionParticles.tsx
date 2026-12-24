"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { hueColors, hueIndex, TAU, toInt, toNumber } from "../core/utils";

export interface RainbowSimpleMotionParticlesProps extends CanvasEffectProps {
  /** Dots on the path. @default 120 */
  particles?: number;
  /** Dot radius in CSS pixels (0.5–10). @default 2 */
  dotSize?: number;
}

interface MotionOptions {
  particles: number;
  dotSize: number;
}

const setupMotion: CanvasSetup<MotionOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  options,
  still,
}) => {
  let tick = 0;
  const fx = (t: number) => w / 2 + (w / 3) * Math.sin(t);
  const fy = (t: number) => h / 2 + (h / 3) * Math.sin(2 * t);
  const colors = hueColors(80, 50);

  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, w, h);

  const step = () => {
    const { particles: count, dotSize } = options();
    tick += 0.02;

    ctx.fillStyle = "rgba(0,0,0,.1)";
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < count; i += 1) {
      const rapport = i / count;
      ctx.fillStyle = colors[hueIndex(rapport * 360)]!;
      ctx.beginPath();
      ctx.arc(fx(tick + rapport * TAU), fy(tick + rapport * Math.PI), dotSize, 0, TAU);
      ctx.fill();
    }
  };

  // At t = 0 the path is a flat line; a still frame waits until it has opened up.
  return loop(step, { warmup: still ? 48 : 1 });
};

/** Rainbow dots chasing each other along a figure-eight. Very light on the CPU. */
export function RainbowSimpleMotionParticles({
  particles = 120,
  dotSize = 2,
  ...rest
}: RainbowSimpleMotionParticlesProps) {
  return (
    <CanvasHost
      {...rest}
      setup={setupMotion}
      options={{
        particles: toInt(particles, 120, 1, 1000),
        dotSize: toNumber(dotSize, 2, 0.5, 10),
      }}
      defaultHeight={320}
      label="Rainbow particles on a looping path"
    />
  );
}
