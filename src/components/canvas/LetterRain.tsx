"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, rand, TAU, toNumber } from "../core/utils";
import {
  backdropPicture,
  buildGlyphs,
  buildSprites,
  type CloudSprites,
  drawCloud,
  GLYPH,
  type Glyph,
  parseColor,
} from "./LetterRainSprites";

export interface LetterRainProps extends CanvasEffectProps, InteractiveProps {
  /** The characters that rain, picked at random: letters, digits, symbols or emoji. @default "ABCDEFGHJKLMNPRSTUVWXYZ0123456789&?" */
  text?: string;
  /** Colour of the glow, the falling characters and the splashes. @default "#ffb545" */
  color?: string;
  /** Colour of the night behind the cloud. @default "#2a1245" */
  background?: string;
  /** Rain strength multiplier (0.2–3). @default 1 */
  density?: number;
  /** Size multiplier of the characters (0.5–2). @default 1 */
  size?: number;
}

interface RainOptions {
  text: string;
  color: string;
  background: string;
  density: number;
  size: number;
  interactive: boolean;
  speed: number;
  /** False while nothing moves: a tap then must not save up a downpour for later. */
  moving: boolean;
  /** Lets a prop change redraw a paused scene. */
  repaint: RefObject<(() => void) | null>;
}

interface Cloud {
  x: number;
  y: number;
  vx: number;
  /** Width in pixels. */
  width: number;
  /** 1 for the main cloud, less for the faint ones behind it. */
  light: number;
  phase: number;
  /** Jolt after a tap, fading back to 0. */
  shake: number;
  owed: number;
  dropped: number;
}

interface Letter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Floor height it lands on: nearer letters land lower in the picture. */
  floor: number;
  glyph: number;
  size: number;
  angle: number;
  turn: number;
  light: number;
  age: number;
  /** 0 while falling; counts up once it has bounced. */
  landed: number;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  reach: number;
  light: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  floor: number;
  light: number;
}

const DEFAULT_TEXT = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789&?";
const DEFAULT_COLOR = "#ffb545";
const DEFAULT_BACKGROUND = "#2a1245";
const GOLDEN = 0.618034;
const MAX_SPARKS = 240;
const FADE = 46;
const RIPPLE_LIFE = 48;

const setupRain: CanvasSetup<RainOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  density: budget,
  options,
  pointer,
}) => {
  const unit = Math.min(h, w * 1.15);
  const horizon = h * 0.8;
  const cloudWidth = clamp(unit * 0.62, 96, w * 0.62);
  const home = { x: w / 2, y: Math.max(cloudWidth * 0.3, h * 0.235) };
  const clouds: Cloud[] = [];
  const makeCloud = (x: number, y: number, width: number, light: number): Cloud => ({
    x: x * w,
    y: y * h,
    vx: 0,
    width,
    light,
    phase: rand(0, TAU),
    shake: 0,
    owed: 0,
    dropped: Math.floor(rand(0, 1000)),
  });
  // Wide boxes get faint neighbours, so the picture is not one cloud in an empty band.
  if (w / h > 1.25) {
    clouds.push(makeCloud(0.15, 0.26, cloudWidth * 0.44, 0.34));
    clouds.push(makeCloud(0.86, 0.2, cloudWidth * 0.5, 0.4));
  }
  if (w / h > 2.4) {
    clouds.push(makeCloud(0.31, 0.13, cloudWidth * 0.3, 0.22));
    clouds.push(makeCloud(0.7, 0.3, cloudWidth * 0.34, 0.26));
  }
  const main = makeCloud(0.5, 0, cloudWidth, 1);
  main.y = home.y;
  clouds.push(main);
  const anchors = clouds.map((cloud) => cloud.x);

  const letters: Letter[] = [];
  const ripples: Ripple[] = [];
  const sparks: Spark[] = [];
  const goal = { x: 0, y: 0, active: false };
  let time = 0;
  let glyphs: Glyph[] = [];
  let sprites: CloudSprites | undefined;
  let backdrop: HTMLCanvasElement | undefined;
  let painted = { text: "", color: "", background: "", size: 0 };

  const gravity = (horizon - home.y) / (48 * 48);

  const drop = (cloud: Cloud) => {
    cloud.dropped += 1;
    // The golden ratio keeps letters that fall together apart, so they stay readable.
    const spread = ((cloud.dropped * GOLDEN) % 1) * 0.8 - 0.4 + rand(-0.02, 0.02);
    const near = Math.random();
    letters.push({
      x: cloud.x + spread * cloud.width,
      y: cloud.y + cloud.width * 0.08,
      vx: cloud.vx * 0.5 + rand(-0.12, 0.12),
      vy: rand(0.1, 1.3) * (unit / 400),
      floor: horizon + (h - horizon) * (0.1 + near * 0.62) * (0.35 + cloud.light * 0.65),
      glyph: Math.floor(rand(0, 1e6)),
      size: clamp(unit * 0.056, 10, 30) * (0.72 + near * 0.62) * (0.5 + cloud.light * 0.5),
      angle: rand(-0.3, 0.3),
      turn: rand(-0.018, 0.018),
      light: cloud.light * rand(0.72, 1),
      age: 0,
      landed: 0,
    });
  };

  const splash = (letter: Letter) => {
    const strength = letter.size / 20;
    ripples.push({
      x: letter.x,
      y: letter.floor,
      age: 0,
      reach: letter.size * rand(1.3, 1.9) * options().size,
      light: letter.light,
    });
    const amount = Math.round(rand(3, 7) * (0.4 + letter.light * 0.6));
    for (let i = 0; i < amount && sparks.length < MAX_SPARKS; i += 1) {
      sparks.push({
        x: letter.x + rand(-3, 3),
        y: letter.floor - 1,
        vx: rand(-1.5, 1.5) * strength,
        vy: -rand(1, 3.1) * strength,
        age: 0,
        life: rand(24, 50),
        floor: letter.floor,
        light: letter.light,
      });
    }
  };

  const moveClouds = (speed: number) => {
    const wander = Math.sin(time * 0.0095) * w * 0.17 + Math.sin(time * 0.0041) * w * 0.05;
    if (!options().interactive) goal.active = false;
    const aimX = goal.active ? goal.x : home.x + wander;
    const aimY = goal.active ? home.y + (goal.y - home.y) * 0.22 : home.y;
    const margin = Math.min(w * 0.5, main.width * 0.5);
    const pull = goal.active ? 0.0016 : 0.0009;
    main.vx += (clamp(aimX, margin, w - margin) - main.x) * pull * speed;
    main.vx *= 0.952 ** speed;
    main.x += main.vx * speed;
    main.y += (clamp(aimY, main.width * 0.27, h * 0.5) - main.y) * 0.02 * speed;
    main.shake *= 0.94 ** speed;
    // The others stay put but lean along a little, which reads as depth.
    for (let i = 0; i < clouds.length - 1; i += 1) {
      const cloud = clouds[i]!;
      const drift = Math.sin(time * 0.004 + cloud.phase) * w * 0.018;
      cloud.x = anchors[i]! + drift + (main.x - w / 2) * 0.12 * cloud.light;
    }
  };

  const step = () => {
    const { speed, density, size } = options();
    // Fewer large characters, or they would melt into one bright blur.
    const flow = density / Math.max(1, size);
    time += speed;
    moveClouds(speed);

    for (const cloud of clouds) {
      const amount = (cloud.width / 190) * (0.35 + cloud.light * 0.65) * (1 + cloud.shake * 5);
      cloud.owed += 0.36 * amount * flow * Math.max(0.75, budget) * speed;
      while (cloud.owed >= 1) {
        cloud.owed -= 1;
        if (letters.length < 420) drop(cloud);
      }
    }

    for (let i = letters.length - 1; i >= 0; i -= 1) {
      const letter = letters[i]!;
      letter.age += speed;
      letter.vy += gravity * speed;
      letter.x += letter.vx * speed;
      letter.y += letter.vy * speed;
      letter.angle += letter.turn * speed;
      if (letter.landed > 0) letter.landed += speed;
      const foot = letter.floor - letter.size * options().size * 0.34;
      if (letter.y > foot && letter.vy > 0) {
        letter.y = foot;
        if (letter.landed === 0) {
          splash(letter);
          letter.landed = 1;
          letter.vy *= -rand(0.3, 0.44);
          letter.vx += rand(-0.55, 0.55);
          letter.turn = rand(-0.07, 0.07);
        } else {
          letter.vy *= -0.3;
          letter.turn *= 0.4;
        }
      }
      if (letter.landed >= FADE) {
        letters[i] = letters[letters.length - 1]!;
        letters.pop();
      }
    }

    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const ripple = ripples[i]!;
      ripple.age += speed;
      if (ripple.age >= RIPPLE_LIFE) {
        ripples[i] = ripples[ripples.length - 1]!;
        ripples.pop();
      }
    }
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const spark = sparks[i]!;
      spark.age += speed;
      spark.vy += 0.11 * speed;
      spark.x += spark.vx * speed;
      spark.y += spark.vy * speed;
      if (spark.y > spark.floor) {
        spark.y = spark.floor;
        spark.vy *= -0.35;
      }
      if (spark.age >= spark.life) {
        sparks[i] = sparks[sparks.length - 1]!;
        sparks.pop();
      }
    }
  };

  const drawFloor = (art: CloudSprites) => {
    for (const cloud of clouds) {
      const width = cloud.width * 1.9;
      const flicker = 0.92 + Math.sin(time * 0.03 + cloud.phase) * 0.08;
      ctx.globalAlpha = 0.5 * cloud.light * flicker;
      const y = horizon + (h - horizon) * 0.42;
      ctx.drawImage(art.glow, cloud.x - width / 2, y - h * 0.13, width, h * 0.26);
    }
    for (const ripple of ripples) {
      const t = ripple.age / RIPPLE_LIFE;
      const radius = ripple.reach * (1 - (1 - t) ** 3);
      ctx.globalAlpha = (1 - t) ** 1.6 * ripple.light * 0.6;
      const pool = ripple.reach * 2.6;
      ctx.drawImage(art.glow, ripple.x - pool / 2, ripple.y - pool * 0.16, pool, pool * 0.32);
      ctx.globalAlpha = (1 - t) * ripple.light * 0.85;
      ctx.lineWidth = Math.max(0.5, (1 - t) * 1.6);
      for (const ring of [1, 0.55]) {
        ctx.beginPath();
        ctx.ellipse(ripple.x, ripple.y, radius * ring, radius * ring * 0.27, 0, 0, TAU);
        ctx.stroke();
      }
    }
  };

  const drawLetters = (art: CloudSprites) => {
    for (const letter of letters) {
      const glyph = glyphs[letter.glyph % glyphs.length];
      if (!glyph) continue;
      const size = letter.size * options().size;
      const box = size * GLYPH.box;
      const fade = letter.landed > 0 ? 1 - letter.landed / FADE : Math.min(1, letter.age / 14);
      const alpha = fade * letter.light;
      const pace = letter.landed > 0 ? 0 : clamp(letter.vy / (unit * 0.016), 0, 1);

      if (pace > 0.15) {
        const length = size * (1 + pace * 3.4);
        const width = size * 0.62;
        ctx.globalAlpha = alpha * pace * 0.42;
        ctx.drawImage(art.streak, letter.x - width / 2, letter.y - length, width, length);
      }

      // The wet floor mirrors a letter more clearly the closer it is.
      const gap = letter.floor - letter.y;
      const mirror = (1 - gap / (h * 0.2)) * 0.34;
      if (mirror > 0.02) {
        ctx.save();
        ctx.translate(letter.x, letter.floor + gap * 0.8);
        ctx.scale(1, -0.8);
        ctx.rotate(letter.angle);
        ctx.globalAlpha = alpha * mirror;
        ctx.drawImage(glyph.tinted, -box / 2, -box / 2, box, box);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(letter.x, letter.y);
      ctx.rotate(letter.angle);
      ctx.scale(1 - pace * 0.08, 1 + pace * 0.14);
      // Fresh letters are white with the cloud's light and cool to the chosen colour.
      const heat = letter.landed > 0 ? Math.max(0, 0.9 - letter.landed / 9) : 0.8 - pace * 1.3;
      ctx.globalAlpha = alpha;
      ctx.drawImage(glyph.tinted, -box / 2, -box / 2, box, box);
      if (heat > 0.05) {
        ctx.globalAlpha = alpha * heat;
        ctx.drawImage(glyph.white, -box / 2, -box / 2, box, box);
      }
      ctx.restore();
    }
  };

  const render = () => {
    const { text, color, background, size } = options();
    if (!sprites || color !== painted.color || background !== painted.background) {
      sprites = buildSprites(
        parseColor(color, DEFAULT_COLOR),
        parseColor(background, DEFAULT_BACKGROUND),
      );
    }
    if (size !== painted.size || color !== painted.color || text !== painted.text) {
      const tint = parseColor(color, DEFAULT_COLOR);
      const pixels = clamp(unit * 0.056, 10, 30) * 1.34 * 1.2 * dpr * size;
      glyphs = buildGlyphs(text, DEFAULT_TEXT, tint, pixels);
    }
    if (!backdrop || background !== painted.background || color !== painted.color) {
      backdrop = backdropPicture(
        w,
        h,
        horizon,
        parseColor(background, DEFAULT_BACKGROUND),
        parseColor(color, DEFAULT_COLOR),
      );
    }
    painted = { text, color, background, size };
    const art = sprites;

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(backdrop, 0, 0, w, h);

    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = art.line;
    drawFloor(art);
    drawLetters(art);
    for (const spark of sparks) {
      const left = 1 - spark.age / spark.life;
      const size = (3 + left * 7) * clamp(unit / 400, 0.7, 1.5);
      ctx.globalAlpha = left * spark.light;
      ctx.drawImage(art.spark, spark.x - size / 2, spark.y - size / 2, size, size);
    }

    for (const cloud of clouds) drawCloud(ctx, art, cloud, time);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const pos = pointer(event);
    goal.x = pos.x;
    goal.y = pos.y;
    goal.active = true;
  };
  const onLeave = () => {
    goal.active = false;
  };
  const onClick = () => {
    const { interactive, moving } = options();
    if (interactive && moving) main.shake = 1;
  };

  const events = new AbortController();
  canvas.addEventListener("pointermove", onPointer, { signal: events.signal });
  canvas.addEventListener("pointerdown", onPointer, { signal: events.signal });
  canvas.addEventListener("pointerleave", onLeave, { signal: events.signal });
  canvas.addEventListener("click", onClick, { signal: events.signal });

  const { repaint } = options();
  repaint.current = render;
  // Long enough for the first letters to have landed.
  const stop = loop(step, { render, nativeSpeed: true, warmup: 150 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** A glowing cloud that rains letters, which bounce off a wet floor in small splashes of light. */
export function LetterRain({
  text = DEFAULT_TEXT,
  color = DEFAULT_COLOR,
  background = DEFAULT_BACKGROUND,
  density = 1,
  size = 1,
  interactive = true,
  speed,
  ...rest
}: LetterRainProps) {
  const repaint = useRef<(() => void) | null>(null);
  const strength = toNumber(density, 1, 0.2, 3);
  const scale = toNumber(size, 1, 0.5, 2);
  const rate = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props redraw a paused scene
  useEffect(() => repaint.current?.(), [text, color, background, scale]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupRain}
      options={{
        text: String(text ?? ""),
        color,
        background,
        density: strength,
        size: scale,
        interactive: Boolean(interactive),
        speed: rate,
        moving: !stopped && rate > 0,
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={400}
      label="Glowing cloud raining letters and digits"
    />
  );
}
