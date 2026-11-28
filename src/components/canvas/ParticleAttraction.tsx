"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { pointerPosition, toInt } from "../core/utils";

export interface ParticleAttractionProps
  extends CanvasEffectProps,
    InteractiveProps {
  /** Particle count, scaled by the quality budget. @default 220 */
  particles?: number;
}

interface AttractionOptions {
  particles: number;
  interactive: boolean;
}

interface Particle {
  x: number;
  y: number;
}

const setupAttraction: CanvasSetup<AttractionOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density,
  options,
}) => {
  let cx = w / 2;
  let cy = h / 2;
  let tick = 0;
  const particles: Particle[] = [];

  const reset = (particle: Particle) => {
    particle.x = Math.random() * w;
    particle.y =
      Math.random() < cy / h
        ? (-Math.random() * h) / 2
        : h + (Math.random() * h) / 2;
    return particle;
  };

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const pos = pointerPosition(event, canvas);
    cx = pos.x;
    cy = pos.y;
  };
  const onPointerLeave = () => {
    cx = w / 2;
    cy = h / 2;
  };

  canvas.addEventListener("pointermove", onPointer);
  canvas.addEventListener("pointerdown", onPointer);
  canvas.addEventListener("pointerleave", onPointerLeave);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);

  const stop = loop(() => {
    tick += 1;
    const max = Math.max(10, Math.round(options().particles * density));

    if (particles.length < max) particles.push(reset({ x: 0, y: 0 }));
    else if (particles.length > max) particles.length = max;

    ctx.fillStyle = "rgba(0,0,0,.08)";
    ctx.fillRect(0, 0, w, h);

    particles.forEach((particle) => {
      const dx = particle.x - cx;
      const dy = particle.y - cy;

      ctx.strokeStyle = `hsl(${dy + tick}, 80%, 50%)`;
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      particle.x -= dx / 50;
      particle.y -= dy / 10;
      ctx.lineTo(particle.x, particle.y);
      ctx.stroke();

      if (Math.abs(dy) < 2) reset(particle);
    });
  });

  return () => {
    stop();
    canvas.removeEventListener("pointermove", onPointer);
    canvas.removeEventListener("pointerdown", onPointer);
    canvas.removeEventListener("pointerleave", onPointerLeave);
  };
};

/** Colourful particles pulled towards the pointer (or the centre). */
export const ParticleAttraction = forwardRef<
  HTMLDivElement,
  ParticleAttractionProps
>(function ParticleAttraction({ particles = 220, interactive = true, ...rest }, ref) {
  return (
    <CanvasHost
      {...rest}
      ref={ref}
      setup={setupAttraction}
      options={{
        particles: toInt(particles, 220, 10, 1500),
        interactive: Boolean(interactive),
      }}
      defaultHeight={320}
      label="Particles attracted to the pointer"
    />
  );
});
