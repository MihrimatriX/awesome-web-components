"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, rand, TAU, toNumber } from "../core/utils";

export interface StardustParticlesProps extends CanvasEffectProps, InteractiveProps {
  /** Main colour of the dust; its neighbours and the night behind it are mixed from it. @default "#3f7bff" */
  color?: string;
  /** Particle count multiplier (0.2–3). The base count already follows the box area. @default 1 */
  density?: number;
  /** How far the layers shift towards the pointer (0–3); near dust moves the most. @default 1 */
  parallax?: number;
  /** Now and then a grain flares up with soft rays. @default true */
  flares?: boolean;
}

type Rgb = readonly [number, number, number];

interface StardustOptions {
  color: string;
  density: number;
  parallax: number;
  flares: boolean;
  interactive: boolean;
  speed: number;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Grain {
  x: number;
  y: number;
  /** 0 (far) – 1 (near). */
  depth: number;
  size: number;
  alpha: number;
  tone: number;
  phase: number;
  twinkle: number;
  /** Radius and rate of its own little wander. */
  sway: number;
  swayRate: number;
}

interface Flare {
  grain: Grain;
  age: number;
  life: number;
  size: number;
}

interface Sprites {
  sky: HTMLCanvasElement;
  fills: readonly string[];
  glows: readonly HTMLCanvasElement[];
  haze: readonly HTMLCanvasElement[];
  flare: HTMLCanvasElement;
  lantern: HTMLCanvasElement;
}

const DEFAULT_COLOR = "#3f7bff";
const WHITE: Rgb = [255, 255, 255];
const NIGHT: Rgb = [2, 4, 16];
const TONES = 4;
/** Shares of the three kinds of grain; the rest is out-of-focus haze close to the eye. */
const DUST_SHARE = 0.7;
const GLOW_SHARE = 0.955;
/** The sky is painted a little larger than the box, so it can shift as well. */
const SKY_MARGIN = 0.04;

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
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

const rgba = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r},${g},${b},${alpha})`;

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  Math.round(from[0] + (to[0] - from[0]) * amount),
  Math.round(from[1] + (to[1] - from[1]) * amount),
  Math.round(from[2] + (to[2] - from[2]) * amount),
];

/** A round sprite from `[offset, colour, alpha]` stops. */
function disc(size: number, stops: ReadonlyArray<readonly [number, Rgb, number]>) {
  const { canvas, ctx } = surface(size, size);
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  for (const [offset, color, alpha] of stops) gradient.addColorStop(offset, rgba(color, alpha));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

const wrap = (value: number, length: number) => ((value % length) + length) % length;

const setupStardust: CanvasSetup<StardustOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  density: budget,
  scale,
  options,
  pointer,
}) => {
  const size = Math.max(0.7, scale);
  // Grains wrap around outside the picture, where nobody sees them jump.
  const margin = 46 * size;
  const fieldW = w + margin * 2;
  const fieldH = h + margin * 2;
  const grains: Grain[] = [];
  const flares: Flare[] = [];
  const camera = { x: 0, y: 0 };
  const look = { x: 0, y: 0, active: false, power: 0, lightX: w / 2, lightY: h / 2 };
  let time = rand(0, 2000);
  let drift = 0;
  let untilFlare = 0;
  let paintedColor = "";
  let sprites: Sprites | undefined;

  const buildSky = (tint: Rgb, tones: readonly Rgb[]) => {
    const { canvas: sky, ctx: sc } = surface(
      w * (1 + SKY_MARGIN * 2) * dpr,
      h * (1 + SKY_MARGIN * 2) * dpr,
    );
    const sw = sky.width;
    const sh = sky.height;
    const reach = Math.hypot(sw, sh);
    sc.fillStyle = rgba(mix(NIGHT, tint, 0.012));
    sc.fillRect(0, 0, sw, sh);

    sc.globalCompositeOperation = "lighter";
    const cloud = (x: number, y: number, radius: number, color: Rgb, alpha: number) => {
      const gradient = sc.createRadialGradient(x, y, 0, x, y, radius);
      for (let i = 0; i <= 6; i += 1) {
        gradient.addColorStop(i / 6, rgba(color, alpha * (1 - i / 6) ** 2));
      }
      sc.fillStyle = gradient;
      sc.fillRect(0, 0, sw, sh);
    };
    cloud(sw * 0.74, sh * 0.3, reach * 0.46, tones[1]!, 0.15);
    cloud(sw * 0.2, sh * 0.82, reach * 0.42, tones[3]!, 0.13);
    cloud(sw * 0.5, sh * 0.55, reach * 0.3, tones[2]!, 0.03);

    // Fine grain hides the steps such a dark gradient would show.
    const noise = surface(256, 256);
    const pixels = noise.ctx.createImageData(256, 256);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = tint[0];
      pixels.data[i + 1] = tint[1];
      pixels.data[i + 2] = tint[2];
      pixels.data[i + 3] = Math.random() * 6;
    }
    noise.ctx.putImageData(pixels, 0, 0);
    sc.fillStyle = sc.createPattern(noise.canvas, "repeat") ?? "transparent";
    sc.fillRect(0, 0, sw, sh);
    return sky;
  };

  const buildSprites = (color: string): Sprites => {
    const tint = parseColor(color, DEFAULT_COLOR);
    const tones: Rgb[] = [
      mix(tint, WHITE, 0.4),
      tint,
      mix(tint, [70, 214, 255], 0.55),
      mix(tint, [104, 62, 255], 0.5),
    ];

    const flare = surface(256, 256);
    flare.ctx.globalCompositeOperation = "lighter";
    flare.ctx.drawImage(
      disc(256, [
        [0, mix(tint, WHITE, 0.6), 0.75],
        [0.1, mix(tint, WHITE, 0.2), 0.34],
        [0.34, tint, 0.1],
        [1, tint, 0],
      ]),
      0,
      0,
    );
    const ray = disc(256, [
      [0, WHITE, 1],
      [0.16, mix(tint, WHITE, 0.65), 0.72],
      [0.5, tint, 0.24],
      [1, tint, 0],
    ]);
    // One long streak and a faint upright one: lens light rather than a cartoon star.
    flare.ctx.drawImage(ray, 0, 124, 256, 8);
    flare.ctx.globalAlpha = 0.45;
    flare.ctx.drawImage(ray, 125, 74, 6, 108);
    flare.ctx.globalAlpha = 1;
    flare.ctx.drawImage(ray, 112, 112, 32, 32);

    return {
      sky: buildSky(tint, tones),
      fills: tones.map((tone) => rgba(mix(tone, WHITE, 0.18))),
      glows: tones.map((tone) =>
        disc(64, [
          [0, mix(tone, WHITE, 0.9), 1],
          [0.1, mix(tone, WHITE, 0.55), 0.95],
          [0.2, tone, 0.62],
          [0.45, tone, 0.2],
          [1, tone, 0],
        ]),
      ),
      haze: tones.map((tone) =>
        disc(128, [
          [0, tone, 0.5],
          [0.55, tone, 0.34],
          [0.8, tone, 0.14],
          [1, tone, 0],
        ]),
      ),
      flare: flare.canvas,
      lantern: disc(128, [
        [0, tint, 0.2],
        [0.35, tint, 0.09],
        [1, tint, 0],
      ]),
    };
  };

  const createGrain = (): Grain => {
    const kind = Math.random();
    const dust = kind < DUST_SHARE;
    const haze = kind >= GLOW_SHARE;
    let x = Math.random();
    let y = Math.random();
    // A third of it gathers in a loose diagonal stream instead of an even scatter.
    if (Math.random() < 0.5) {
      const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.26;
      y = 0.84 - x * 0.66 + spread;
      x += spread * 0.2;
    }
    const depth = haze ? rand(0.8, 1) : dust ? Math.random() * 0.7 : rand(0.25, 0.9);
    return {
      x: x * fieldW,
      y: y * fieldH,
      depth,
      size: haze
        ? rand(18, 62) * size
        : dust
          ? rand(0.45, 0.85) + depth * 0.75
          : (6 + Math.random() ** 2.5 * 16 + depth * 12) * size,
      alpha: haze ? rand(0.1, 0.19) : dust ? rand(0.4, 1) : rand(0.5, 1),
      tone: Math.random() < 0.45 ? 1 : Math.floor(Math.random() * TONES),
      phase: rand(0, TAU),
      twinkle: rand(0.012, 0.045),
      sway: rand(2, 9) * size * (0.3 + depth),
      swayRate: rand(0.004, 0.011),
    };
  };

  // The glowing ones are drawn with sprites, the dust as plain circles.
  const isDust = (grain: Grain) => grain.size < 2;
  const isHaze = (grain: Grain) => grain.alpha < 0.2;

  const place = (grain: Grain) => {
    const sway = time * grain.swayRate + grain.phase;
    const pull = 0.12 + grain.depth;
    return {
      x:
        wrap(grain.x + drift * pull + camera.x * pull + Math.sin(sway) * grain.sway, fieldW) -
        margin,
      y:
        wrap(
          grain.y - drift * 0.34 * pull + camera.y * pull + Math.cos(sway * 0.8) * grain.sway,
          fieldH,
        ) - margin,
    };
  };

  const syncCount = () => {
    const base = Math.min(1100, 110 + (w * h) / 620);
    const count = Math.round(base * options().density * Math.max(0.7, budget));
    while (grains.length < count) grains.push(createGrain());
    grains.length = count;
  };

  /** Lights up the grain nearest to a spot, if there is a suitable one. */
  const startFlare = (x: number, y: number, age = 0) => {
    let chosen: Grain | undefined;
    let nearest = Infinity;
    for (const grain of grains) {
      if (isDust(grain) || isHaze(grain)) continue;
      const at = place(grain);
      const distance = Math.hypot(at.x - x, at.y - y);
      if (distance < nearest && !flares.some((flare) => flare.grain === grain)) {
        nearest = distance;
        chosen = grain;
      }
    }
    if (!chosen) return;
    flares.push({
      grain: chosen,
      age,
      life: rand(130, 210),
      size: clamp(Math.min(w, h) * rand(0.42, 0.72), 90, 420) * (0.6 + chosen.depth * 0.5),
    });
  };

  const step = () => {
    const { speed, parallax, flares: flaresOn, interactive } = options();
    if (!interactive) look.active = false;
    time += speed;
    drift += 0.2 * size * speed;

    // Without a pointer the camera wanders by itself, slowly enough to go unnoticed.
    const shift = Math.min(margin * 0.9, 34 * size) * parallax;
    const aimX = look.active ? look.x : Math.sin(time * 0.0042) * 0.45;
    const aimY = look.active ? look.y : Math.cos(time * 0.0031) * 0.35;
    camera.x += (aimX * shift - camera.x) * 0.035;
    camera.y += (aimY * shift * 0.7 - camera.y) * 0.035;
    look.power += ((look.active ? 1 : 0) - look.power) * 0.05;

    for (let i = flares.length - 1; i >= 0; i -= 1) {
      const flare = flares[i]!;
      flare.age += speed;
      if (flare.age >= flare.life) flares.splice(i, 1);
    }
    untilFlare -= speed;
    if (flaresOn && untilFlare <= 0) {
      untilFlare = rand(70, 190);
      if (flares.length < 3) startFlare(w * rand(0.08, 0.92), h * rand(0.12, 0.88));
    }
  };

  const render = () => {
    const { color, flares: flaresOn } = options();
    if (!sprites || color !== paintedColor) {
      sprites = buildSprites(color);
      paintedColor = color;
    }
    syncCount();
    const { sky, fills, glows, haze, flare: flareSprite, lantern } = sprites;

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    const skyX = clamp(camera.x * 0.1, -w * SKY_MARGIN, w * SKY_MARGIN);
    const skyY = clamp(camera.y * 0.1, -h * SKY_MARGIN, h * SKY_MARGIN);
    ctx.drawImage(
      sky,
      skyX - w * SKY_MARGIN,
      skyY - h * SKY_MARGIN,
      w * (1 + SKY_MARGIN * 2),
      h * (1 + SKY_MARGIN * 2),
    );
    ctx.globalCompositeOperation = "lighter";

    const reach = clamp(Math.min(w, h) * 0.42, 70, 260);
    if (look.power > 0.01) {
      ctx.globalAlpha = look.power;
      ctx.drawImage(lantern, look.lightX - reach, look.lightY - reach, reach * 2, reach * 2);
    }

    for (const grain of grains) {
      const { x, y } = place(grain);
      const edge = grain.size;
      if (x < -edge || y < -edge || x > w + edge || y > h + edge) continue;
      const wave = 0.5 + 0.5 * Math.sin(time * grain.twinkle + grain.phase);
      const hazy = isHaze(grain);
      let alpha = grain.alpha * (hazy ? 0.7 + wave * 0.3 : 0.2 + 0.8 * wave * wave);
      if (look.power > 0.01 && !hazy) {
        // Dust around the pointer catches its light.
        const closeness = 1 - Math.hypot(x - look.lightX, y - look.lightY) / reach;
        if (closeness > 0) alpha += closeness * look.power * 0.55;
      }
      ctx.globalAlpha = Math.min(1, alpha);

      if (isDust(grain)) {
        ctx.fillStyle = fills[grain.tone]!;
        ctx.beginPath();
        ctx.arc(x, y, grain.size, 0, TAU);
        ctx.fill();
      } else {
        const drawn = hazy ? grain.size : grain.size * (0.8 + wave * 0.35);
        const sprite = hazy ? haze[grain.tone]! : glows[grain.tone]!;
        ctx.drawImage(sprite, x - drawn / 2, y - drawn / 2, drawn, drawn);
      }
    }

    if (flaresOn) {
      for (const { grain, age, life, size: full } of flares) {
        const { x, y } = place(grain);
        // Rises faster than it fades.
        const glow = Math.sin(Math.PI * (age / life) ** 0.6) ** 2;
        const drawn = full * (0.55 + glow * 0.45);
        ctx.globalAlpha = glow * 0.95;
        ctx.drawImage(flareSprite, x - drawn / 2, y - drawn / 2, drawn, drawn);
      }
    }
    ctx.globalAlpha = 1;
  };

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const point = pointer(event);
    look.active = true;
    look.x = clamp((point.x / w) * 2 - 1, -1, 1);
    look.y = clamp((point.y / h) * 2 - 1, -1, 1);
    look.lightX = point.x;
    look.lightY = point.y;
  };
  const onLeave = () => {
    look.active = false;
  };
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerdown", onPointer, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  // The first picture already has one flare at its height.
  syncCount();
  startFlare(w * 0.7, h * 0.36, 52);
  untilFlare = rand(60, 120);
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, nativeSpeed: true });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** Twinkling dust drifting through a deep night sky in several depths, with an occasional soft flare. */
export function StardustParticles({
  color = DEFAULT_COLOR,
  density = 1,
  parallax = 1,
  flares = true,
  interactive = true,
  speed,
  ...rest
}: StardustParticlesProps) {
  const repaint = useRef<(() => void) | null>(null);
  const count = toNumber(density, 1, 0.2, 3);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props redraw a paused scene
  useEffect(() => repaint.current?.(), [color, count, flares]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupStardust}
      options={{
        color,
        density: count,
        parallax: toNumber(parallax, 1, 0, 3),
        flares: Boolean(flares),
        interactive: Boolean(interactive),
        speed: toNumber(speed, 1, 0, 4),
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={380}
      label="Glowing dust drifting through a deep blue night"
    />
  );
}
