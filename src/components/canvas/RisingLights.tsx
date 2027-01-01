"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { clamp, rand, TAU, toNumber } from "../core/utils";

export interface RisingLightsProps extends CanvasEffectProps {
  /** Colour of the lines, their glow and the sparks. @default "#22ff4a" */
  color?: string;
  /** Light count multiplier (0.2–3). The base count already follows the box width. @default 1 */
  density?: number;
  /** Length multiplier of the lines behind the beads (0.2–2.5). @default 1 */
  trail?: number;
  /** Small embers shed by the brighter beads, and the soft burst when one burns out. @default true */
  sparks?: boolean;
}

type Rgb = readonly [number, number, number];

interface RisingOptions {
  color: string;
  density: number;
  trail: number;
  sparks: boolean;
  speed: number;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Light {
  /** 0–1 across the box. */
  x: number;
  /** 0 (far) – 1 (near): drives size, speed and brightness together. */
  depth: number;
  head: number;
  tail: number;
  /** Line length before the `trail` multiplier. */
  reach: number;
  velocity: number;
  glow: number;
  phase: number;
  /** Where the bead burns out; below zero it leaves through the top instead. */
  apex: number;
  burning: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

interface Sprites {
  halo: HTMLCanvasElement;
  core: HTMLCanvasElement;
  bead: HTMLCanvasElement;
  floor: CanvasGradient;
}

const DEFAULT_COLOR = "#22ff4a";
const GOLDEN = 0.618034;
const MAX_SPARKS = 220;

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: width === 1 });
  return { canvas, ctx: ctx as CanvasRenderingContext2D };
}

/** Any CSS colour as RGB, painted and read back; an invalid one gives the fallback. */
function parseColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1, 1);
  ctx.fillStyle = fallback;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

const rgba = ([r, g, b]: Rgb, alpha: number) => `rgba(${r},${g},${b},${alpha})`;

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  Math.round(from[0] + (to[0] - from[0]) * amount),
  Math.round(from[1] + (to[1] - from[1]) * amount),
  Math.round(from[2] + (to[2] - from[2]) * amount),
];

const WHITE: Rgb = [255, 255, 255];

const setupRisingLights: CanvasSetup<RisingOptions> = ({
  loop,
  ctx,
  width: w,
  height: h,
  density: budget,
  scale,
  options,
}) => {
  const size = Math.max(0.68, scale);
  const lights: Light[] = [];
  const sparks: Spark[] = [];
  let spawned = Math.floor(Math.random() * 1000);
  let time = 0;
  let paintedColor = "";
  let sprites: Sprites | undefined;

  const shade = ctx.createLinearGradient(0, 0, 0, h * 0.18);
  shade.addColorStop(0, "rgba(0,0,0,.7)");
  shade.addColorStop(0.45, "rgba(0,0,0,.25)");
  shade.addColorStop(1, "rgba(0,0,0,0)");

  const buildSprites = (color: string): Sprites => {
    const tint = parseColor(color, DEFAULT_COLOR);
    const hot = mix(tint, WHITE, 0.55);

    // The line's light: fades down its length, then masked to a soft width.
    const halo = surface(48, 256);
    const fall = halo.ctx.createLinearGradient(0, 0, 0, 256);
    // The soft start keeps the flat end of the sprite from cutting through the bead.
    fall.addColorStop(0, rgba(tint, 0));
    fall.addColorStop(0.035, rgba(tint, 0.66));
    fall.addColorStop(0.22, rgba(tint, 0.38));
    fall.addColorStop(0.6, rgba(tint, 0.1));
    fall.addColorStop(1, rgba(tint, 0));
    halo.ctx.fillStyle = fall;
    halo.ctx.fillRect(0, 0, 48, 256);
    const mask = halo.ctx.createLinearGradient(0, 0, 48, 0);
    for (let i = 0; i <= 12; i += 1) {
      const offset = (i / 12) * 2 - 1;
      const edge = 1 - Math.abs(offset);
      mask.addColorStop(
        i / 12,
        `rgba(0,0,0,${Math.exp(-offset * offset * 7) * Math.min(1, edge * 4)})`,
      );
    }
    halo.ctx.globalCompositeOperation = "destination-in";
    halo.ctx.fillStyle = mask;
    halo.ctx.fillRect(0, 0, 48, 256);

    const core = surface(4, 256);
    const line = core.ctx.createLinearGradient(0, 0, 0, 256);
    line.addColorStop(0, rgba(hot, 0));
    line.addColorStop(0.015, rgba(hot, 1));
    line.addColorStop(0.12, rgba(mix(tint, WHITE, 0.2), 0.9));
    line.addColorStop(0.5, rgba(tint, 0.42));
    line.addColorStop(1, rgba(tint, 0));
    core.ctx.fillStyle = line;
    core.ctx.fillRect(0, 0, 4, 256);

    const bead = surface(96, 96);
    const glow = bead.ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(0.07, rgba(mix(tint, WHITE, 0.85), 1));
    glow.addColorStop(0.14, rgba(mix(tint, WHITE, 0.25), 0.85));
    glow.addColorStop(0.26, rgba(tint, 0.36));
    glow.addColorStop(0.55, rgba(tint, 0.09));
    glow.addColorStop(1, rgba(tint, 0));
    bead.ctx.fillStyle = glow;
    bead.ctx.fillRect(0, 0, 96, 96);

    const floor = ctx.createRadialGradient(w / 2, h * 1.9, h * 0.75, w / 2, h * 1.9, h * 1.75);
    floor.addColorStop(0, rgba(tint, 0.24));
    floor.addColorStop(0.45, rgba(tint, 0.08));
    floor.addColorStop(1, rgba(tint, 0));

    return { halo: halo.canvas, core: core.canvas, bead: bead.canvas, floor };
  };

  const launch = (light: Light, anywhere: boolean) => {
    spawned += 1;
    // The golden ratio spreads neighbours apart where plain random numbers would clump.
    light.x = (spawned * GOLDEN + rand(-0.012, 0.012) + 1) % 1;
    light.depth = Math.random() ** 1.3;
    light.reach = h * rand(0.28, 0.5) * (0.65 + light.depth);
    light.velocity = (0.45 + light.depth * 1.75) * rand(0.8, 1.25) * size;
    light.glow = (0.24 + light.depth * 0.76) * rand(0.8, 1.1);
    light.phase = rand(0, TAU);
    light.apex = Math.random() < 0.5 ? h * rand(0.14, 0.6) : -1;
    light.burning = false;
    light.head = h + rand(0, h * 0.5);
    if (anywhere) light.head = rand(Math.max(light.apex, 0), h * 1.15);
    light.tail = light.head;
    if (anywhere) light.tail += light.reach * options().trail;
    return light;
  };

  const syncCount = () => {
    const base = 8 + w / (13.5 * size);
    const count = Math.round(base * options().density * Math.max(0.8, budget));
    while (lights.length < count) lights.push(launch({} as Light, true));
    lights.length = count;
  };

  const shed = (light: Light, x: number, burst: boolean) => {
    if (!options().sparks || sparks.length >= MAX_SPARKS) return;
    const angle = rand(0, TAU);
    const force = burst ? rand(0.3, 1.9) * size : rand(0.05, 0.28) * size;
    // A burst starts as a small cloud: from a single point it would look like a solid clump.
    const ahead = burst ? rand(1, 7) : 0;
    sparks.push({
      x: x + Math.cos(angle) * force * ahead + rand(-1, 1),
      y: light.head + Math.sin(angle) * force * ahead,
      vx: Math.cos(angle) * force,
      vy: burst
        ? Math.sin(angle) * force - light.velocity * 0.12
        : -light.velocity * rand(0.1, 0.5),
      age: 0,
      life: rand(45, 120),
      size: (6 + Math.random() ** 2 * 17) * size * (0.55 + light.depth * 0.6),
    });
  };

  const step = () => {
    const { trail, speed } = options();
    syncCount();
    time += speed;

    for (const light of lights) {
      const reach = light.reach * trail;
      if (light.head < light.apex) light.burning = true;

      if (light.burning) {
        // The bead slows to a stop while its own line catches up, then it pops.
        light.head -= light.velocity * 0.12 * speed;
        light.tail -= light.velocity * 1.5 * speed;
        if (light.tail - light.head < 4) {
          const burst = 4 + Math.round(light.depth * 12);
          for (let i = 0; i < burst; i += 1) shed(light, light.x * w, true);
          launch(light, false);
        }
        continue;
      }

      light.head -= light.velocity * speed;
      light.tail = Math.min(Math.max(light.tail, light.head), light.head + reach);
      if (light.head < h && light.depth > 0.3 && Math.random() < 0.035 * light.depth * speed) {
        shed(light, light.x * w, false);
      }
      if (light.tail < 0) launch(light, false);
    }

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const spark = sparks[i]!;
      spark.age += speed;
      spark.x += spark.vx * speed;
      spark.y += spark.vy * speed;
      spark.vx *= 1 - 0.028 * speed;
      spark.vy = spark.vy * (1 - 0.028 * speed) + 0.008 * size * speed;
      if (spark.age >= spark.life) {
        sparks[i] = sparks[sparks.length - 1]!;
        sparks.pop();
      }
    }
  };

  const render = () => {
    const { color } = options();
    if (!sprites || color !== paintedColor) {
      sprites = buildSprites(color);
      paintedColor = color;
    }
    syncCount();
    const { halo, core, bead, floor } = sprites;

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.85 + Math.sin(time * 0.012) * 0.15;
    ctx.fillStyle = floor;
    ctx.fillRect(0, 0, w, h);

    for (const light of lights) {
      if (light.head > h + 40) continue;
      const x = light.x * w;
      const length = light.tail - light.head;
      const flicker = 0.86 + Math.sin(time * 0.05 + light.phase) * 0.14;
      const fullness = clamp(length / (light.reach * options().trail), 0, 1);
      // As the line is used up its light gathers in the bead.
      const flare = light.burning ? 1 + (1 - fullness) * 0.9 : 1;
      const near = light.depth;

      if (length > 1) {
        const haloWidth = (6 + near * 22) * size;
        ctx.globalAlpha = Math.min(1, light.glow * flicker);
        ctx.drawImage(halo, x - haloWidth / 2, light.head, haloWidth, length);
        const coreWidth = (0.75 + near * 1.5) * Math.min(1.25, size);
        ctx.drawImage(core, x - coreWidth / 2, light.head, coreWidth, length);
      }
      const beadSize = (11 + near * 46) * size * flare;
      ctx.globalAlpha = Math.min(1, light.glow * flicker * 1.15);
      ctx.drawImage(bead, x - beadSize / 2, light.head - beadSize / 2, beadSize, beadSize);
    }

    for (const spark of sparks) {
      const left = 1 - spark.age / spark.life;
      ctx.globalAlpha = left * (0.65 + Math.sin(spark.age * 0.45) * 0.35);
      const drawn = spark.size * (0.45 + left * 0.55);
      ctx.drawImage(bead, spark.x - drawn / 2, spark.y - drawn / 2, drawn, drawn);
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h * 0.18);
  };

  const { repaint } = options();
  repaint.current = () => {
    // Lines normally grow as they rise; a paused scene has to show a new length at once.
    const { trail } = options();
    for (const light of lights) {
      if (!light.burning) light.tail = light.head + light.reach * trail;
    }
    render();
  };
  // Long enough for the first sparks and a few burnt-out beads to be in the picture.
  const stop = loop(step, { render, nativeSpeed: true, warmup: 90 });

  return () => {
    stop();
    repaint.current = null;
  };
};

/** Glowing vertical lines with bright beads at their heads, rising through the dark at different depths. */
export function RisingLights({
  color = DEFAULT_COLOR,
  density = 1,
  trail = 1,
  sparks = true,
  speed,
  ...rest
}: RisingLightsProps) {
  const repaint = useRef<(() => void) | null>(null);
  const count = toNumber(density, 1, 0.2, 3);
  const length = toNumber(trail, 1, 0.2, 2.5);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props redraw a paused scene
  useEffect(() => repaint.current?.(), [color, count, length]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupRisingLights}
      options={{
        color,
        density: count,
        trail: length,
        sparks: Boolean(sparks),
        speed: toNumber(speed, 1, 0, 4),
        repaint,
      }}
      defaultHeight={360}
      label="Glowing lines of light rising in the dark"
    />
  );
}
