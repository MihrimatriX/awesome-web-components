"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { TAU, pointerPosition, toInt } from "../core/utils";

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
}) => {
    let tick = 0;
    let centerX = w / 2;
    let centerY = h / 2;
    const particles: Particle[] = [];
    const particleCaches = new Map<number, HTMLCanvasElement>();
    const orbits: Orbit[] = Array.from({ length: options().orbits }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      rad: Math.random() * TAU,
      radWave: Math.random() * TAU,
      velWave: Math.random() * TAU,
    }));

    const stepOrbit = (orbit: Orbit) => {
      orbit.rad +=
        OPTS.orbitRadIncrementer +
        OPTS.orbitAddedRad *
          Math.sin((orbit.radWave += Math.random() * OPTS.orbitAddedRadWaveIncrementer));

      const len =
        OPTS.orbitBaseVel +
        OPTS.orbitAddedVel * Math.sin((orbit.velWave += OPTS.orbitVelWaveIncrementer));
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

      ctx.strokeStyle = `hsla(${(orbit.x / w) * 360 + tick},80%,60%,.22)`;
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

    // A pre-rendered dot per hue is much cheaper than an arc fill per particle.
    const dotFor = (hue: number): HTMLCanvasElement => {
      let cache = particleCaches.get(hue);
      if (cache) return cache;
      cache = document.createElement("canvas");
      cache.width = cache.height = OPTS.particleSize;
      const context = cache.getContext("2d");
      if (context) {
        context.fillStyle = `hsla(${hue},70%,55%,.3)`;
        context.beginPath();
        context.arc(HALF_SIZE, HALF_SIZE, HALF_SIZE, 0, TAU);
        context.fill();
      }
      particleCaches.set(hue, cache);
      return cache;
    };

    const stepParticle = (particle: Particle) => {
      for (const orbit of orbits) {
        const dx = orbit.x - particle.x;
        const dy = orbit.y - particle.y;
        const force = OPTS.particleInertia / (dx * dx + dy * dy + 1);
        const rad = Math.atan2(dy, dx);
        particle.vx += force * Math.cos(rad);
        particle.vy += force * Math.sin(rad);
      }

      particle.vx *= OPTS.particleFriction;
      particle.vy *= OPTS.particleFriction;
      particle.x += particle.vx;
      particle.y += particle.vy;

      // Bounded key: an ever-growing tick would create a new cached canvas every frame.
      const hue = (((particle.x / w) * 360 + tick) | 0) % 360;
      ctx.drawImage(dotFor((hue + 360) % 360), particle.x - HALF_SIZE, particle.y - HALF_SIZE);

      if (particle.x < 0 || particle.x > w || particle.y < 0 || particle.y > h) {
        resetParticle(particle);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!options().interactive) return;
      const pos = pointerPosition(event, canvas);
      centerX = pos.x;
      centerY = pos.y;
    };
    const onPointerLeave = () => {
      centerX = w / 2;
      centerY = h / 2;
    };

    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, w, h);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);

    const stop = loop(() => {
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
      particles.forEach(stepParticle);
    });

    return () => {
      stop();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
};

/** Particles flung around by wandering gravity wells; the pointer moves the source. */
export const GravityParticles = forwardRef<HTMLDivElement, GravityParticlesProps>(
  function GravityParticles(
    { particles = 220, orbits = 7, interactive = true, ...rest },
    ref,
  ) {
    const orbitCount = toInt(orbits, 7, 1, 20);
    return (
      <CanvasHost
        {...rest}
        ref={ref}
        setup={setupGravity}
        resetKey={String(orbitCount)}
        options={{
          particles: toInt(particles, 220, 20, 1500),
          orbits: orbitCount,
          interactive: Boolean(interactive),
        }}
        defaultHeight={340}
        label="Gravity particle orbit animation"
      />
    );
  },
);
