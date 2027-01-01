"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, rand, TAU, toNumber } from "../core/utils";
import {
  type Bolt,
  cloudLayer,
  glowSprite,
  landscape,
  makeBolt,
  mix,
  parseColor,
  rgba,
  surface,
  tinted,
  WHITE,
} from "./LightningStormScene";

export interface LightningStormProps extends CanvasEffectProps, InteractiveProps {
  /** Rain strength, 0 (dry) – 2 (downpour). @default 1 */
  rain?: number;
  /** Wind from -1 (blows left) to 1 (blows right): slants the rain and drives the clouds. @default -0.45 */
  wind?: number;
  /** Seconds between lightning strikes (4–60); 0 leaves them to clicks and taps. @default 7 */
  interval?: number;
  /** Colour of the lightning and its light. @default "#b9c8ff" */
  color?: string;
  /** Called at each strike with its position in the box, 0–1. Handy for thunder. */
  onStrike?: (strike: { x: number; y: number }) => void;
}

interface StormOptions {
  rain: number;
  wind: number;
  interval: number;
  color: string;
  interactive: boolean;
  speed: number;
  stopped: boolean;
  onStrike?: (strike: { x: number; y: number }) => void;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Drop {
  x: number;
  y: number;
  pace: number;
  /** Where it breaks on the sea or the rocks. */
  end: number;
  wet: boolean;
}

interface RainLayer {
  drops: Drop[];
  share: number;
  length: number;
  width: number;
  velocity: number;
  alpha: number;
}

interface Splash {
  x: number;
  y: number;
  age: number;
  size: number;
  /** On water a splash leaves a ring; on rock it only sprays. */
  wet: boolean;
}

const DEFAULT_COLOR = "#b9c8ff";
const STEPS_PER_SECOND = 60;
/**
 * Photosensitive viewers: one bright flash at most in this time, whatever the props, the
 * speed or the number of clicks, and its light swells and fades without flicker.
 */
const MIN_FLASH_GAP = 3.2 * STEPS_PER_SECOND;
/** Shared by every storm on the page, and kept when a resize rebuilds the scene. */
let lastFlash = Number.NEGATIVE_INFINITY;
const sinceLastFlash = () => ((performance.now() - lastFlash) / 1000) * STEPS_PER_SECOND;
const REVEAL = 9;
const SWELL = 15;
const FADE = 150;
const SPLASH_LIFE = 20;
const STILL_LIGHT = 0.5;

const setupStorm: CanvasSetup<StormOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  density: budget,
  options,
  pointer,
  still,
}) => {
  const unit = Math.min(h, w * 1.1);
  const horizon = h * 0.7;
  const cloudBase = h * 0.3;
  const land = landscape(w, h, horizon, dpr);
  const far = cloudLayer(3, [54, 66, 98], WHITE, 0.3);
  const near = cloudLayer(41, [33, 41, 64], WHITE, 0.12);
  const warm = glowSprite([255, 190, 110]);
  const mask = surface(Math.min(320, w / 2), Math.min(200, h / 2));

  const layers: RainLayer[] = [
    { drops: [], share: 0.16, length: 0.045, width: 0.7, velocity: 0.019, alpha: 0.2 },
    { drops: [], share: 0.1, length: 0.085, width: 1, velocity: 0.03, alpha: 0.27 },
    { drops: [], share: 0.028, length: 0.17, width: 1.7, velocity: 0.05, alpha: 0.17 },
  ];
  const splashes: Splash[] = [];
  const swell = Array.from({ length: 15 }, (_, row) => ({
    t: (row + 0.4) / 15,
    phase: rand(0, TAU),
    drift: rand(0.7, 1.3),
    // Uneven dashes: the crests break up instead of running right across the box.
    dashes: Array.from({ length: 8 }, () => unit * rand(0.05, 0.42) * (0.3 + row / 15)),
  }));
  const body = ctx.createLinearGradient(0, 0, 0, 1);
  body.addColorStop(0, "rgba(84,112,164,.5)");
  body.addColorStop(0.22, "rgba(40,58,96,.34)");
  body.addColorStop(1, "rgba(8,13,26,0)");
  const mist = glowSprite([150, 172, 212]);

  let time = rand(0, 400);
  let gust = options().wind;
  let aimedWind = gust;
  let bolt: Bolt | undefined;
  /** Steps since the strike began. These count real time: `speed` must not hurry a flash. */
  let sinceStrike = 1e6;
  let untilNext = still ? 1e6 : 74;
  /** A scene that starts still shows one bolt, held at a calm brightness. */
  let posed = false;
  let waiting: { x: number; y: number } | undefined;
  let charge = 0;
  let tintName = "";
  let light = glowSprite([185, 200, 255]);
  let tint = parseColor(DEFAULT_COLOR, DEFAULT_COLOR);
  let lit: HTMLCanvasElement[] = [];
  let sea: CanvasGradient | undefined;
  let sky: CanvasGradient | undefined;

  const applyColor = (color: string) => {
    if (color === tintName) return;
    tintName = color;
    tint = parseColor(color, DEFAULT_COLOR);
    light = glowSprite(tint);
    lit = [tinted(far.lit, tint), tinted(near.lit, tint)];
    sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#090d19");
    sky.addColorStop(0.55, "#18213a");
    sky.addColorStop(1, rgba(mix([58, 74, 108], tint, 0.12), 1));
    sea = ctx.createLinearGradient(0, horizon, 0, h);
    sea.addColorStop(0, "#2b3a5a");
    sea.addColorStop(0.2, "#1a2640");
    sea.addColorStop(1, "#0a101d");
  };

  const aim = (target?: { x: number; y: number }) => {
    const x = target ? target.x : w * rand(0.16, 0.6);
    // Out at sea it hits the water between the horizon and the shore; rocks are nearer.
    const shore = land.ground(x);
    const surfaceY = Math.min(shore, horizon + (h - horizon) * rand(0.05, 0.22));
    const hitY = target && target.y > horizon && target.y < shore ? target.y : surfaceY;
    const through = {
      x,
      y: target ? clamp(target.y, cloudBase * 1.15, hitY) : hitY * rand(0.55, 0.7),
    };
    const hit = { x: target ? x : x + rand(-0.06, 0.06) * unit, y: hitY };
    const from = { x: x + rand(-0.2, 0.2) * unit, y: cloudBase * 0.55 };
    bolt = makeBolt(w, h, from, through, hit, tint, dpr);
  };

  const report = () => {
    if (bolt) options().onStrike?.({ x: bolt.hitX / w, y: bolt.hitY / h });
  };

  const strike = (target?: { x: number; y: number }) => {
    aim(target);
    sinceStrike = 0;
    lastFlash = performance.now();
    untilNext = Math.max(MIN_FLASH_GAP, options().interval * STEPS_PER_SECOND * rand(0.85, 1.25));
    report();
  };
  const mayFlash = () => sinceStrike > MIN_FLASH_GAP && sinceLastFlash() > MIN_FLASH_GAP;

  /** Brightness of the scene, 0–1: a soft swell, then a long fade. */
  const flashLevel = () => {
    if (posed) return STILL_LIGHT;
    const t = sinceStrike - REVEAL * 0.5;
    if (t < 0 || t > SWELL + FADE) return 0;
    if (t < SWELL) return 0.5 - 0.5 * Math.cos((t / SWELL) * Math.PI);
    const out = (t - SWELL) / FADE;
    return (1 - out) ** 2 * (0.35 + 0.65 * Math.exp(-out * 3));
  };

  const seed = (drop: Drop, anywhere: boolean) => {
    const slant = gust * 0.62;
    drop.x = rand(-0.1, 1.1) * w - slant * h * 0.5;
    drop.y = anywhere ? rand(-0.2, 1) * h : -rand(0.02, 0.3) * h;
    drop.pace = rand(0.82, 1.2);
    const water = horizon + (h - horizon) * rand(0.15, 1.1);
    // Where the slanted path meets the rock face: two rounds are close enough.
    let rock = land.ground(drop.x + slant * (water - drop.y));
    rock = land.ground(drop.x + slant * (Math.min(rock, water) - drop.y));
    drop.wet = rock > water;
    drop.end = drop.wet ? water : rock + rand(0, 0.012) * unit;
    return drop;
  };

  const syncRain = () => {
    const { rain } = options();
    for (const layer of layers) {
      const count = Math.round((w * h) ** 0.5 * layer.share * rain * 2.2 * Math.max(0.6, budget));
      while (layer.drops.length < count) layer.drops.push(seed({} as Drop, true));
      layer.drops.length = count;
    }
  };

  const step = () => {
    const { speed, wind, interval } = options();
    time += speed;
    aimedWind = wind;
    gust += (wind * (1 + Math.sin(time * 0.006) * 0.22) - gust) * 0.02 * speed;
    syncRain();

    sinceStrike += 1;
    if (posed) {
      // Motion was switched on: the held bolt fades from the brightness it has.
      posed = false;
      sinceStrike = REVEAL + SWELL + FADE * 0.16;
      lastFlash = performance.now();
      untilNext = MIN_FLASH_GAP;
    }
    // A shorter `interval` applies at once instead of after the long wait it replaces.
    if (interval > 0) untilNext = Math.min(untilNext, interval * STEPS_PER_SECOND * 1.25);
    untilNext -= 1;
    if (waiting) charge = Math.min(1, charge + 0.05);
    else charge *= 0.9;
    if (waiting && mayFlash()) {
      strike(waiting);
      waiting = undefined;
    } else if (untilNext <= 0 && interval > 0 && mayFlash()) strike();

    for (const [index, layer] of layers.entries()) {
      const fall = h * layer.velocity * speed;
      for (const drop of layer.drops) {
        drop.y += fall * drop.pace;
        drop.x += fall * drop.pace * gust * 0.62;
        if (drop.y < drop.end) continue;
        if (index > 0 && splashes.length < 150) {
          const nearness = clamp((drop.end - horizon) / (h - horizon), 0.15, 1);
          splashes.push({
            x: drop.x,
            y: drop.end,
            age: 0,
            size: unit * 0.014 * (0.35 + nearness),
            wet: drop.wet,
          });
        }
        seed(drop, false);
      }
    }
    for (let i = splashes.length - 1; i >= 0; i -= 1) {
      const splash = splashes[i]!;
      splash.age += speed;
      if (splash.age >= SPLASH_LIFE) {
        splashes[i] = splashes[splashes.length - 1]!;
        splashes.pop();
      }
    }
  };

  const tile = (target: CanvasRenderingContext2D, image: HTMLCanvasElement, deck: Deck) => {
    const start = -(((deck.shift % deck.width) + deck.width) % deck.width || 0);
    for (let x = start; x < deck.span; x += deck.width) {
      target.drawImage(image, x, deck.y, deck.width + 0.5, deck.height);
    }
  };

  const drawSky = (level: number) => {
    const width = Math.max(w * 0.62, h * 1.9);
    const decks = [
      { layer: far, shift: -time * (0.12 + gust * 0.5), y: -h * 0.04, width, height: h * 0.62 },
      {
        layer: near,
        shift: -time * (0.2 + gust * 1.1),
        y: -h * 0.09,
        width: width * 1.35,
        height: h * 0.55,
      },
    ];
    for (const [index, deck] of decks.entries()) {
      ctx.globalAlpha = 1;
      tile(ctx, deck.layer.dark, { ...deck, span: w });
      if (level <= 0.01 || !bolt) continue;
      // The same cloud, lit: only around the channel, fading out with distance.
      const sheet = mask.ctx;
      const mw = mask.canvas.width;
      const mh = mask.canvas.height;
      sheet.globalCompositeOperation = "source-over";
      sheet.clearRect(0, 0, mw, mh);
      sheet.save();
      sheet.scale(mw / w, mh / (h * 0.62));
      tile(sheet, lit[index]!, { ...deck, span: w });
      sheet.globalCompositeOperation = "destination-in";
      const reach = Math.max(w * 0.42, h * 0.75);
      const y = cloudBase * 0.75;
      const falloff = sheet.createRadialGradient(bolt.x, y, 0, bolt.x, y, reach);
      falloff.addColorStop(0, "#000");
      falloff.addColorStop(0.3, "rgba(0,0,0,.6)");
      falloff.addColorStop(0.65, "rgba(0,0,0,.2)");
      falloff.addColorStop(1, "rgba(0,0,0,.05)");
      sheet.fillStyle = falloff;
      sheet.fillRect(0, 0, w, h);
      sheet.restore();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = level * (index === 0 ? 0.8 : 0.62);
      ctx.drawImage(mask.canvas, 0, 0, w, h * 0.62);
      ctx.globalCompositeOperation = "source-over";
    }
  };

  const drawSea = (level: number) => {
    ctx.globalAlpha = 1;
    ctx.fillStyle = sea ?? "#111a2e";
    ctx.fillRect(0, horizon, w, h - horizon);

    if (level > 0.01 && bolt) {
      // The bolt mirrored in strips that slide apart like broken water.
      ctx.globalCompositeOperation = "lighter";
      const ratio = bolt.picture.height / h;
      const strips = 26;
      const depth = h - bolt.hitY;
      for (let i = 0; i < strips; i += 1) {
        const t = i / strips;
        const slide = Math.sin(time * 0.05 + i * 1.7) * unit * (0.004 + t * 0.016);
        const sourceY = (bolt.hitY - (t + 1 / strips) * depth * 1.9) * ratio;
        if (sourceY < 0) break;
        ctx.globalAlpha = level * 0.5 * (1 - t) ** 1.2;
        ctx.drawImage(
          bolt.picture,
          0,
          sourceY,
          bolt.picture.width,
          ((depth * 1.9) / strips) * ratio,
          slide,
          bolt.hitY + t * depth,
          w,
          depth / strips + 0.6,
        );
      }
      ctx.globalAlpha = level * 0.55;
      const pool = Math.max(w * 0.7, h);
      ctx.drawImage(light, bolt.hitX - pool / 2, horizon - h * 0.16, pool, h * 0.42);
      ctx.globalCompositeOperation = "source-over";
    }

    // Swells: each row is nearer, taller and slower than the one behind it.
    for (const row of swell) {
      const near = row.t ** 1.7;
      const y = horizon + near * (h - horizon) * 1.05;
      const height = unit * (0.002 + near * 0.02);
      const long = unit * (0.05 + near * 0.3);
      const travel = time * (0.012 + near * 0.012) * row.drift * (gust < 0 ? 1 : -1);
      const stride = Math.max(5, long / 7);
      const top = (x: number) =>
        y -
        height * Math.sin(x / long + travel + row.phase) -
        height * 0.6 * Math.sin((x / long) * 2.3 + travel * 1.6 + row.phase * 2);
      const trace = () => {
        ctx.beginPath();
        ctx.moveTo(0, top(0));
        for (let x = stride; x < w + stride; x += stride) ctx.lineTo(x, top(x));
      };
      const thick = height * 4.5 + unit * 0.006;
      trace();
      ctx.lineTo(w + stride, y + thick);
      ctx.lineTo(0, y + thick);
      ctx.save();
      // The one gradient is stretched to the height of each swell.
      ctx.translate(0, y - height * 1.6);
      ctx.scale(1, thick + height * 1.6);
      ctx.globalAlpha = 0.55 + level * 0.45;
      ctx.fillStyle = body;
      ctx.fill();
      ctx.restore();

      trace();
      ctx.setLineDash(row.dashes);
      ctx.lineDashOffset = travel * long;
      ctx.globalAlpha = 0.2 + near * 0.3 + level * 0.35;
      ctx.strokeStyle = "#a9bfe6";
      ctx.lineWidth = 0.6 + near * 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Spray where the swell breaks on the rocks.
    ctx.globalCompositeOperation = "lighter";
    for (const [index, x] of land.surf.entries()) {
      for (let i = 0; i < 3; i += 1) {
        const beat = 0.5 + 0.5 * Math.sin(time * 0.022 + index * 2 + i * 1.9);
        const size = unit * (0.12 + i * 0.07) * (0.7 + beat * 0.5);
        const top = h * (0.965 - i * 0.05) - beat * unit * 0.03;
        ctx.globalAlpha = (0.1 + beat * 0.17) * (1 + level);
        ctx.drawImage(mist, x - size * (0.75 - i * 0.1), top - size * 0.3, size * 1.3, size * 0.62);
      }
    }
    ctx.globalCompositeOperation = "source-over";
  };

  const drawRain = (level: number) => {
    const slant = gust * 0.62;
    ctx.strokeStyle = "#c3d2f2";
    for (const layer of layers) {
      ctx.globalAlpha = Math.min(0.6, layer.alpha * (1 + level * 1.1));
      ctx.lineWidth = layer.width * clamp(unit / 420, 0.75, 1.5);
      ctx.beginPath();
      for (const drop of layer.drops) {
        const length = h * layer.length * drop.pace;
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - length * slant, drop.y - length);
      }
      ctx.stroke();
    }
    ctx.lineWidth = Math.max(0.6, unit * 0.0019);
    for (const splash of splashes) {
      const t = splash.age / SPLASH_LIFE;
      const reach = splash.size * (0.3 + t);
      ctx.globalAlpha = (1 - t) * (0.34 + level * 0.4);
      ctx.beginPath();
      if (splash.wet) ctx.ellipse(splash.x, splash.y, reach, reach * 0.26, 0, 0, TAU);
      const hop = Math.sin(t * Math.PI) * splash.size * 1.3;
      ctx.moveTo(splash.x - reach * 0.5, splash.y - hop * 0.6);
      ctx.lineTo(splash.x - reach * 0.6, splash.y - hop);
      ctx.moveTo(splash.x + reach * 0.4, splash.y - hop * 0.9);
      ctx.lineTo(splash.x + reach * 0.55, splash.y - hop * 1.3);
      ctx.stroke();
    }
  };

  const drawLamp = () => {
    const { x, y } = land.lamp;
    const turn = time * 0.011;
    ctx.globalCompositeOperation = "lighter";
    // Two beams sweep round slowly; seen from the side they only lengthen and shorten.
    for (const side of [0, Math.PI]) {
      const facing = Math.cos(turn + side);
      const length = facing * Math.max(w * 0.55, unit * 0.8);
      const spread = unit * 0.075 * (0.4 + Math.abs(facing) * 0.6);
      if (Math.abs(length) < 2) continue;
      const beam = ctx.createLinearGradient(x, 0, x + length, 0);
      beam.addColorStop(0, "rgba(255,214,150,.42)");
      beam.addColorStop(0.35, "rgba(255,214,150,.12)");
      beam.addColorStop(1, "rgba(255,214,150,0)");
      ctx.fillStyle = beam;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y - unit * 0.006);
      ctx.lineTo(x + length, y - spread);
      ctx.lineTo(x + length, y + spread);
      ctx.lineTo(x, y + unit * 0.006);
      ctx.closePath();
      ctx.fill();
    }
    const glow = unit * (0.22 + 0.05 * Math.abs(Math.sin(turn)));
    ctx.globalAlpha = 0.95;
    ctx.drawImage(warm, x - glow / 2, y - glow / 2, glow, glow);
    ctx.globalCompositeOperation = "source-over";
  };

  const render = () => {
    const { color, stopped, wind } = options();
    applyColor(color);
    if (stopped && wind !== aimedWind) {
      gust = wind;
      aimedWind = wind;
    }
    syncRain();
    if (still && stopped && !bolt) {
      aim({ x: w * 0.36, y: h * 0.48 });
      posed = true;
    }
    const level = flashLevel();

    ctx.globalAlpha = 1;
    ctx.fillStyle = sky ?? "#090d19";
    ctx.fillRect(0, 0, w, horizon + 1);
    drawSky(level);
    drawSea(level);

    if (bolt) {
      ctx.globalCompositeOperation = "lighter";
      const shown = posed ? 1 : clamp(sinceStrike / REVEAL, 0, 1);
      const glow = posed ? 0.9 : Math.max(level, sinceStrike < SWELL ? shown * 0.35 : 0);
      if (glow > 0.01) {
        // The leader feels its way down before the channel lights up.
        const alpha = Math.min(1, glow * 1.25);
        const ratio = bolt.picture.height / h;
        const slice = (from: number, to: number) => {
          const height = (to - from) * ratio;
          const width = bolt?.picture.width ?? 0;
          if (bolt)
            ctx.drawImage(bolt.picture, 0, from * ratio, width, height, 0, from, w, to - from);
        };
        ctx.globalAlpha = alpha;
        if (shown === 1) slice(0, h);
        else {
          const tip = bolt.hitY * (0.15 + shown * 0.85);
          const soft = unit * 0.02;
          slice(0, tip);
          for (let i = 1; i <= 8; i += 1) {
            ctx.globalAlpha = alpha * (1 - i / 9);
            slice(Math.min(h, tip + (i - 1) * soft), Math.min(h, tip + i * soft) + 0.01);
          }
        }
        if (shown === 1) {
          const burst = unit * (0.3 + level * 0.16);
          ctx.globalAlpha = level * 0.85;
          ctx.drawImage(light, bolt.hitX - burst / 2, bolt.hitY - burst / 2, burst, burst);
        }
      }
      ctx.globalCompositeOperation = "source-over";
    }

    ctx.globalAlpha = 1;
    ctx.drawImage(land.dark, 0, 0, w, h);
    if (level > 0.01) {
      ctx.globalAlpha = level * 0.85;
      ctx.drawImage(land.lit, 0, 0, w, h);
    }
    drawLamp();
    drawRain(level);

    if (charge > 0.02 && waiting) {
      // Static gathers where the next strike was called, until it may come down.
      const size = unit * (0.1 + 0.05 * Math.sin(time * 0.12)) * (0.6 + charge * 0.5);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = charge * 0.5;
      ctx.drawImage(light, waiting.x - size / 2, waiting.y - size / 2, size, size);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.globalAlpha = 1;
  };

  // `click`, not `pointerdown`: a finger that only scrolls the page calls no lightning.
  const onClick = (event: MouseEvent) => {
    const { interactive, stopped } = options();
    if (!interactive) return;
    const target = pointer(event as PointerEvent);
    if (stopped) {
      if (!posed) return;
      aim(target);
      render();
      report();
      return;
    }
    waiting = target;
  };
  const events = new AbortController();
  canvas.addEventListener("click", onClick, { signal: events.signal });

  const { repaint } = options();
  repaint.current = render;
  applyColor(options().color);
  const stop = loop(step, { render, nativeSpeed: true, warmup: 24 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

interface Deck {
  shift: number;
  y: number;
  width: number;
  height: number;
  span: number;
}

/** A thunderstorm over the sea: slanting rain, and branching lightning that lights up clouds, waves and cliffs. */
export function LightningStorm({
  rain = 1,
  wind = -0.45,
  interval = 7,
  color = DEFAULT_COLOR,
  interactive = true,
  onStrike,
  speed,
  ...rest
}: LightningStormProps) {
  const repaint = useRef<(() => void) | null>(null);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const strength = toNumber(rain, 1, 0, 2);
  const seconds = toNumber(interval, 7, 0, 60);
  const blow = toNumber(wind, -0.45, -1, 1);
  const rate = toNumber(speed, 1, 0, 4);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props redraw a paused scene
  useEffect(() => repaint.current?.(), [strength, color, blow]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupStorm}
      options={{
        rain: strength,
        wind: blow,
        interval: seconds > 0 ? Math.max(4, seconds) : 0,
        color,
        interactive: Boolean(interactive),
        speed: rate,
        stopped: stopped || rate === 0,
        onStrike,
        repaint,
      }}
      defaultHeight={400}
      label="Thunderstorm over the sea at night, with a lighthouse"
    />
  );
}
