"use client";

import { forwardRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { TAU, pointerPosition, toInt, toNumber } from "../core/utils";

export interface FireworksProps extends CanvasEffectProps, InteractiveProps {
  /** Most particles on screen at once. Scaled down by the quality budget on small boxes. @default 100 */
  particles?: number;
  /** Launch bursts on its own, without a click. @default true */
  autoLaunch?: boolean;
  /** Particles per click / tap burst (1–20). @default 1 */
  burstSize?: number;
}

interface FireworksOptions {
  particles: number;
  autoLaunch: boolean;
  interactive: boolean;
  burstSize: number;
  speed: number;
}

const BASE = {
  baseSize: 8,
  addedSize: 8,
  baseSpeed: 0.1,
  addedSpeed: 0.1,
  baseAccel: 0.06,
  addedAccel: 0.1,
  colorAttenuator: 0.01,
  baseAlpha: 0.2,
  addedAlpha: 0.2,
  baseLineNum: 3,
  addedLineNum: 8,
  speedSizeMultiplier: 0.3,
};

const setupFireworks: CanvasSetup<FireworksOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density,
  options,
}) => {
  let tick = 0;
  const cx = w / 2;
  const cy = h / 2;
  const limit = () => Math.max(5, Math.round(options().particles * density));

  class Particle {
    originX: number;
    originY: number;
    x = 0;
    y = 0;
    size = 0;
    speed = 0;
    accel = 0;
    vx = 0;
    vy = 0;
    ax = 0;
    ay = 0;
    startTick = 0;

    constructor(x = 0, y = 0) {
      this.originX = x;
      this.originY = y;
      this.reset();
    }

    reset() {
      // Speed is read on every relaunch, so the slider takes effect without a restart.
      const speedValue = options().speed;
      const rad = Math.random() * TAU;
      this.x = this.originX;
      this.y = this.originY;
      this.size = BASE.baseSize + BASE.addedSize * Math.random();
      this.speed = (BASE.baseSpeed + BASE.addedSpeed * Math.random()) * speedValue;
      this.accel = (BASE.baseAccel + BASE.addedAccel * Math.random()) * speedValue;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      this.vx = cos * this.speed;
      this.vy = sin * this.speed;
      this.ax = cos * this.accel;
      this.ay = sin * this.accel;
      this.startTick = tick;
    }

    step() {
      this.speed += this.accel;
      this.x += this.vx += this.ax;
      this.y += this.vy += this.ay;

      ctx.strokeStyle = `hsla(${
        this.startTick + (tick - this.startTick) * BASE.colorAttenuator
      }, 80%, 50%, ${BASE.baseAlpha + BASE.addedAlpha * Math.random()})`;
      ctx.beginPath();

      const num = (BASE.baseLineNum + BASE.addedLineNum * Math.random()) | 0;
      const prevPointX = this.x - this.vx * 3;
      const prevPointY = this.y - this.vy * 3;
      const added = this.size + this.speed * BASE.speedSizeMultiplier;

      for (let i = 0; i < num; i += 1) {
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(
          prevPointX + (Math.random() - 0.5) * added,
          prevPointY + (Math.random() - 0.5) * added,
        );
      }

      ctx.stroke();

      if (this.x < -cx || this.x > cx || this.y < -cy || this.y > cy) {
        this.reset();
      }
    }
  }

  const particles: Particle[] = [];

  const spawn = (x: number, y: number) => {
    const amount = options().burstSize;
    for (let i = 0; i < amount; i += 1) {
      if (particles.length >= limit()) particles.shift();
      particles.push(new Particle(x - cx, y - cy));
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!options().interactive) return;
    const pos = pointerPosition(event, canvas);
    spawn(pos.x, pos.y);
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  ctx.fillStyle = "#222";
  ctx.fillRect(0, 0, w, h);

  const step = () => {
    const { speed, autoLaunch } = options();
    tick += speed;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(20,20,20,.1)";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    const max = limit();
    while (particles.length > max) particles.shift();
    if (autoLaunch && particles.length < max && Math.random() < 0.5) {
      particles.push(new Particle());
    }

    ctx.save();
    ctx.translate(cx, cy);
    particles.forEach((particle) => particle.step());
    ctx.restore();
  };

  // Warm up so the first visible frame is already a burst, not an empty canvas.
  for (let i = 0; i < 45; i += 1) step();
  const stop = loop(step, { nativeSpeed: true });

  return () => {
    stop();
    canvas.removeEventListener("pointerdown", onPointerDown);
  };
};

/** Fireworks that launch on their own and on click / tap. */
export const Fireworks = forwardRef<HTMLDivElement, FireworksProps>(
  function Fireworks(
    {
      particles = 100,
      autoLaunch = true,
      interactive = true,
      burstSize = 1,
      speed = 1,
      ...rest
    },
    ref,
  ) {
    const options: FireworksOptions = {
      particles: toInt(particles, 100, 1, 1000),
      autoLaunch: Boolean(autoLaunch),
      interactive: Boolean(interactive),
      burstSize: toInt(burstSize, 1, 1, 20),
      speed: toNumber(speed, 1, 0, 3),
    };

    return (
      <CanvasHost
        {...rest}
        ref={ref}
        setup={setupFireworks}
        options={options}
        defaultHeight={360}
        label="Fireworks animation"
      />
    );
  },
);
