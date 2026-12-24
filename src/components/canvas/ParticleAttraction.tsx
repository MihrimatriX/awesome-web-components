"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { hueColors, hueIndex, toInt } from "../core/utils";

export interface ParticleAttractionProps extends CanvasEffectProps, InteractiveProps {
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
  pointer,
  still,
}) => {
  let cx = w / 2;
  let cy = h / 2;
  let tick = 0;
  const particles: Particle[] = [];
  const colors = hueColors(80, 50);

  const reset = (particle: Particle) => {
    particle.x = Math.random() * w;
    particle.y = Math.random() < cy / h ? (-Math.random() * h) / 2 : h + (Math.random() * h) / 2;
    return particle;
  };

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const pos = pointer(event);
    cx = pos.x;
    cy = pos.y;
  };
  const onPointerLeave = () => {
    cx = w / 2;
    cy = h / 2;
  };

  const events = new AbortController();
  canvas.addEventListener("pointermove", onPointer, { signal: events.signal });
  canvas.addEventListener("pointerdown", onPointer, { signal: events.signal });
  canvas.addEventListener("pointerleave", onPointerLeave, { signal: events.signal });
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);

  const step = () => {
    tick += 1;
    const max = Math.max(10, Math.round(options().particles * density));

    if (particles.length < max) particles.push(reset({ x: 0, y: 0 }));
    else if (particles.length > max) particles.length = max;

    ctx.fillStyle = "rgba(0,0,0,.08)";
    ctx.fillRect(0, 0, w, h);

    for (const particle of particles) {
      const dx = particle.x - cx;
      const dy = particle.y - cy;

      ctx.strokeStyle = colors[hueIndex(dy + tick)]!;
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      particle.x -= dx / 50;
      particle.y -= dy / 10;
      ctx.lineTo(particle.x, particle.y);
      ctx.stroke();

      if (Math.abs(dy) < 2) reset(particle);
    }
  };

  // Particles join one per step; a still frame needs enough of them to show the shape.
  const stop = loop(step, { warmup: still ? 120 : 1 });

  return () => {
    stop();
    events.abort();
  };
};

/** Colourful particles pulled towards the pointer (or the centre). */
export function ParticleAttraction({
  particles = 220,
  interactive = true,
  ...rest
}: ParticleAttractionProps) {
  return (
    <CanvasHost
      {...rest}
      setup={setupAttraction}
      options={{
        particles: toInt(particles, 220, 10, 1500),
        interactive: Boolean(interactive),
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={320}
      label="Particles attracted to the pointer"
    />
  );
}
