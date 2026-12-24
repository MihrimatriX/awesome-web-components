"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { hueColors, hueIndex, TAU, toInt } from "../core/utils";

export interface GravityParticlesProps extends CanvasEffectProps, InteractiveProps {
  /** Particle count, scaled by the quality budget. @default 220 */
  particles?: number;
  /** Gravity wells wandering the box (1–20). Rebuilds the scene when changed. @default 7 */
  orbits?: number;
}

interface GravityOptions {
  particles: number;
  orbits: number;
  interactive: boolean;
}

const OPTS = {
  particleInitialVel: 2,
  particleInertia: 1000,
  particleFriction: 0.99,
  particleSize: 4,
  orbitBaseVel: 1,
  orbitAddedVel: 0.5,
  orbitVelWaveIncrementer: 0.01,
  orbitRadIncrementer: 0.01,
  orbitAddedRad: 0.01,
  orbitAddedRadWaveIncrementer: 0.001,
  orbitSize: 20,
  orbitLines: 10,
  repaintAlpha: 0.1,
};
const HALF_SIZE = OPTS.particleSize / 2;
/** Dot sprites are drawn at this many pixels, sharp up to DPR 2. */
const DOT_CELL = OPTS.particleSize * 2;
const HUE_BANDS = 72;

interface Orbit {
  x: number;
  y: number;
  rad: number;
  radWave: number;
  velWave: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const setupGravity: CanvasSetup<GravityOptions> = ({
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
  let tick = 0;
  let centerX = w / 2;
  let centerY = h / 2;
  const particles: Particle[] = [];
  const orbitColors = hueColors(80, 60);

  // One pre-rendered dot per hue band in a single strip: much cheaper than an arc fill
  // per particle, and one source image lets the browser batch the draws.
  const dots = document.createElement("canvas");
  dots.width = DOT_CELL * HUE_BANDS;
  dots.height = DOT_CELL;
  const dotsCtx = dots.getContext("2d");
  if (!dotsCtx) return undefined;
  for (let band = 0; band < HUE_BANDS; band += 1) {
    dotsCtx.fillStyle = `hsla(${band * 5}, 70%, 55%, 0.3)`;
    dotsCtx.beginPath();
    dotsCtx.arc((band + 0.5) * DOT_CELL, DOT_CELL / 2, DOT_CELL / 2, 0, TAU);
    dotsCtx.fill();
  }

  const orbits: Orbit[] = Array.from({ length: options().orbits }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    rad: Math.random() * TAU,
    radWave: Math.random() * TAU,
    velWave: Math.random() * TAU,
  }));

  const stepOrbit = (orbit: Orbit) => {
    orbit.radWave += Math.random() * OPTS.orbitAddedRadWaveIncrementer;
    orbit.rad += OPTS.orbitRadIncrementer + OPTS.orbitAddedRad * Math.sin(orbit.radWave);

    orbit.velWave += OPTS.orbitVelWaveIncrementer;
    const len = OPTS.orbitBaseVel + OPTS.orbitAddedVel * Math.sin(orbit.velWave);
    let vx = len * Math.cos(orbit.rad);
    let vy = len * Math.sin(orbit.rad);
    let revertX = true;
    let revertY = true;

    orbit.x += vx;
    orbit.y += vy;

    if (orbit.x < 0) orbit.x = 0;
    else if (orbit.x > w) orbit.x = w;
    else revertX = false;

    if (orbit.y < 0) orbit.y = 0;
    else if (orbit.y > h) orbit.y = h;
    else revertY = false;

    if (revertX || revertY) {
      if (revertX) vx *= -1;
      if (revertY) vy *= -1;
      orbit.rad = Math.atan2(vy, vx);
    }

    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = orbitColors[hueIndex((orbit.x / w) * 360 + tick)]!;
    ctx.beginPath();
    for (let i = 0; i < OPTS.orbitLines; i += 1) {
      const len2 = (1 - Math.sqrt(Math.random())) * OPTS.orbitSize;
      const rad = Math.random() * TAU;
      ctx.moveTo(orbit.x + len2 * Math.cos(rad), orbit.y + len2 * Math.sin(rad));
      ctx.lineTo(orbit.x, orbit.y);
    }
    ctx.stroke();
  };

  const resetParticle = (particle: Particle): Particle => {
    particle.x = centerX;
    particle.y = centerY;
    const rad = Math.random() * TAU;
    particle.vx = OPTS.particleInitialVel * Math.cos(rad);
    particle.vy = OPTS.particleInitialVel * Math.sin(rad);
    return particle;
  };

  const stepParticle = (particle: Particle) => {
    for (const orbit of orbits) {
      const dx = orbit.x - particle.x;
      const dy = orbit.y - particle.y;
      const squared = dx * dx + dy * dy;
      if (squared === 0) continue;
      const pull = OPTS.particleInertia / (squared + 1) / Math.sqrt(squared);
      particle.vx += pull * dx;
      particle.vy += pull * dy;
    }

    particle.vx *= OPTS.particleFriction;
    particle.vy *= OPTS.particleFriction;
    particle.x += particle.vx;
    particle.y += particle.vy;

    const band = Math.floor(hueIndex((particle.x / w) * 360 + tick) / 5);
    ctx.drawImage(
      dots,
      band * DOT_CELL,
      0,
      DOT_CELL,
      DOT_CELL,
      particle.x - HALF_SIZE,
      particle.y - HALF_SIZE,
      OPTS.particleSize,
      OPTS.particleSize,
    );

    if (particle.x < 0 || particle.x > w || particle.y < 0 || particle.y > h) {
      resetParticle(particle);
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    const pos = pointer(event);
    centerX = pos.x;
    centerY = pos.y;
  };
  const onPointerLeave = () => {
    centerX = w / 2;
    centerY = h / 2;
  };

  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, w, h);
  const events = new AbortController();
  canvas.addEventListener("pointermove", onPointerMove, { signal: events.signal });
  canvas.addEventListener("pointerdown", onPointerMove, { signal: events.signal });
  canvas.addEventListener("pointerleave", onPointerLeave, { signal: events.signal });

  const step = () => {
    tick += 1;
    const max = Math.max(20, Math.round(options().particles * density));
    if (particles.length < max) particles.push(resetParticle({ x: 0, y: 0, vx: 0, vy: 0 }));
    else if (particles.length > max) particles.length = max;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `rgba(0,0,0,${OPTS.repaintAlpha})`;
    ctx.fillRect(0, 0, w, h);
    // Additive blending lets overlapping faint particles build up into glow.
    ctx.globalCompositeOperation = "lighter";
    orbits.forEach(stepOrbit);
    ctx.globalAlpha = 1;
    particles.forEach(stepParticle);
  };

  const stop = loop(step, { warmup: still ? 90 : 1 });

  return () => {
    stop();
    events.abort();
  };
};

/** Particles flung around by wandering gravity wells; the pointer moves the source. */
export function GravityParticles({
  particles = 220,
  orbits = 7,
  interactive = true,
  ...rest
}: GravityParticlesProps) {
  const orbitCount = toInt(orbits, 7, 1, 20);
  return (
    <CanvasHost
      {...rest}
      setup={setupGravity}
      resetKey={String(orbitCount)}
      options={{
        particles: toInt(particles, 220, 20, 1500),
        orbits: orbitCount,
        interactive: Boolean(interactive),
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={340}
      label="Gravity particle orbit animation"
    />
  );
}
