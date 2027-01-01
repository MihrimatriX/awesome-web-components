import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, type Point, TAU } from "../core/utils";
import {
  GRAIN_LEVELS,
  glintSprite,
  grainTiles,
  haloSprite,
  paintBackdrop,
  readColor,
  shade,
  surface,
} from "./GoldDustTextArt";
import { buildTexture, type TextTexture } from "./GoldDustTextParts";

export interface DustOptions {
  words: readonly string[];
  dust: number;
  color: string;
  background: string;
  hold: number;
  interactive: boolean;
  stopped: boolean;
  /** Filled by the scene: draws one frame on demand. */
  repaint: { current: (() => void) | null };
}

const GOLD = { r: 245, g: 181, b: 46 };
const NIGHT = { r: 28, g: 7, b: 22 };

/** Steps (60 per second) the spark needs for a line, and for the jump to the next one. */
const LINE_STEPS = 52;
const ONE_LINE_STEPS = 84;
const HOP_STEPS = 12;
/** The metal closes this long after the spark has passed. */
const LAG = 20;
const BLOW_STEPS = 62;
/** From the first grain that lifts off to the next phrase. */
const GONE_STEPS = 108;
/** The component opens with its first phrase already half written. */
const HEAD_START = 62;
const SHOWER = 420;

interface Grain {
  x: number;
  y: number;
  /** Step at which the spark throws it, and how long it flies. */
  born: number;
  life: number;
  ox: number;
  oy: number;
  bx: number;
  by: number;
  swirl: number;
  phase: number;
  size: number;
  /** Its place in the blow-away, in steps. */
  leaves: number;
  wind: number;
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

interface Glint {
  x: number;
  y: number;
  age: number;
  life: number;
  size: number;
}

export const setupGoldDust: CanvasSetup<DustOptions> = ({
  canvas,
  ctx,
  loop,
  width,
  height,
  dpr,
  density,
  scale,
  still,
  options,
  pointer,
}) => {
  // Structural: a change of these two rebuilds the scene through `resetKey`.
  const { words, dust } = options();
  const count = Math.round(dust * clamp(density, 0.45, 1));
  const tiles = grainTiles();
  const [backdrop, back] = surface(width, height);
  let palette: string[] = [];
  let glint = glintSprite(GOLD);
  let halo = haloSprite(GOLD);
  let painted = { color: "", background: "" };

  let index = 0;
  let time = 0;
  let blowAt = Number.POSITIVE_INFINITY;
  let text = null as unknown as TextTexture;
  let grains: Grain[] = [];
  const flakes: Flake[] = [];
  let glints: Glint[] = [];
  let held: Point | null = null;
  const motes = Array.from({ length: Math.round(70 * density) }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    drift: scale * (0.05 + Math.random() * 0.25),
    rise: scale * (Math.random() * 0.22 - 0.04),
    size: scale * (0.9 + Math.random() ** 3 * 2.6),
    phase: Math.random() * TAU,
  }));

  const lineSteps = () => (text.lines.length > 1 ? LINE_STEPS : ONE_LINE_STEPS);
  const lineStart = (line: number) => line * (lineSteps() + HOP_STEPS);
  const written = () => lineStart(text.lines.length - 1) + lineSteps();

  /** The spark's path: along each line in waves, then over to the start of the next. */
  const sparkAt = (at: number): Point => {
    const steps = lineSteps();
    const line = clamp(Math.floor(at / (steps + HOP_STEPS)), 0, text.lines.length - 1);
    const row = text.lines[line]!;
    const reach = text.size * 0.3;
    const u = (at - lineStart(line)) / steps;
    const along = (v: number, from: typeof row) => ({
      x: from.left + (from.right - from.left) * v,
      y: from.middle + Math.sin(v * 11 + 0.6) * reach * (1 - 0.25 * v),
    });
    const next = text.lines[line + 1];
    if (u <= 1 || !next) return along(u, row);
    const a = along(1, row);
    const b = along(0, next);
    const hop = clamp((at - lineStart(line) - steps) / HOP_STEPS, 0, 1);
    const eased = hop * hop * (3 - 2 * hop);
    return { x: a.x + (b.x - a.x) * eased, y: a.y + (b.y - a.y) * eased };
  };

  const scatter = () => {
    const { points, size, x, width: wide } = text;
    const steps = lineSteps();
    grains = Array.from({ length: points.length / 3 }, (_, i) => {
      const tx = points[i * 3]!;
      const line = points[i * 3 + 2]!;
      const row = text.lines[line]!;
      const u = clamp((tx - row.left) / Math.max(1, row.right - row.left), 0, 1);
      const born = lineStart(line) + u * steps + (Math.random() - 0.6) * 9;
      const from = sparkAt(Math.max(0, born));
      const angle = Math.random() * TAU;
      const burst = size * (0.15 + Math.random() ** 2 * 1.1);
      return {
        x: tx,
        y: points[i * 3 + 1]!,
        born,
        life: 24 + Math.random() * 30,
        ox: from.x,
        oy: from.y,
        // Thrown backwards and up more often than forwards.
        bx: Math.cos(angle) * burst - burst * 0.35,
        by: Math.sin(angle) * burst - burst * 0.1,
        swirl: size * (0.1 + Math.random() * 0.45) * (Math.random() < 0.5 ? -1 : 1),
        phase: Math.random() * TAU,
        size: Math.max(0.9, size * (0.008 + Math.random() ** 3 * 0.014)),
        leaves: ((tx - x) / wide) * BLOW_STEPS + (Math.random() - 0.3) * 16,
        wind: 0.6 + Math.random() * 0.9,
      };
    });
  };

  const compose = (restart: boolean) => {
    const gold = readColor(options().color, GOLD);
    const phrase = words[index % words.length] ?? " ";
    text = buildTexture(phrase, gold, tiles, { width, height, dpr }, count);
    if (!restart) return;
    time = 0;
    blowAt = Number.POSITIVE_INFINITY;
    glints = [];
    scatter();
  };

  const theme = () => {
    const { color, background } = options();
    if (painted.color === color && painted.background === background) return;
    const recolor = painted.color !== color;
    painted = { color, background };
    const gold = readColor(color, GOLD);
    const night = readColor(background, NIGHT);
    if (recolor) {
      palette = [shade(gold, -0.25), shade(gold, 0.1), shade(gold, 0.5), shade(gold, 0.9)];
      glint = glintSprite(gold);
      halo = haloSprite(gold);
      // The letters keep their place and the phrase its time; only the metal changes.
      if (text) compose(false);
    }
    paintBackdrop(back, night, gold, { width, height, scale });
  };

  const shed = (at: Point, amount: number, push: number) => {
    for (let i = 0; i < amount; i += 1) {
      const angle = Math.random() * TAU;
      const force = scale * (0.4 + Math.random() ** 2 * 4.2) * push;
      const flake: Flake = {
        x: at.x,
        y: at.y,
        vx: Math.cos(angle) * force - scale * 0.5,
        vy: Math.sin(angle) * force - scale * 0.7,
        age: 0,
        life: 34 + Math.random() * 70,
        size: scale * (0.7 + Math.random() ** 3 * 2),
      };
      if (flakes.length < SHOWER) flakes.push(flake);
      else flakes[Math.floor(Math.random() * SHOWER)] = flake;
    }
  };

  const step = () => {
    theme();
    time += 1;
    if (time < written() + 4) shed(sparkAt(time), 5, 1);
    const settled = written() + LAG + 8;
    if (time === settled) blowAt = time + Math.round(options().hold * 60);
    if (time > blowAt + GONE_STEPS) {
      index = (index + 1) % words.length;
      compose(true);
    }
    for (let i = flakes.length - 1; i >= 0; i -= 1) {
      const flake = flakes[i]!;
      flake.age += 1;
      if (flake.age > flake.life) {
        flakes[i] = flakes.at(-1)!;
        flakes.pop();
        continue;
      }
      flake.vx *= 0.965;
      flake.vy = flake.vy * 0.965 + scale * 0.075;
      flake.x += flake.vx;
      flake.y += flake.vy;
    }
    for (const mote of motes) {
      mote.x = (mote.x + mote.drift + width) % width;
      mote.y = (mote.y - mote.rise + height) % height;
    }
    glints = glints.filter((star) => {
      star.age += 1;
      return star.age < star.life;
    });
    const calm = time > LAG + 12 && time < blowAt;
    if (calm && time % 3 === 0) {
      // A little of the gold keeps trickling off the letters.
      const from = grains[Math.floor(Math.random() * grains.length)];
      if (from && time > from.born + from.life) shed(from, 1, 0.16);
    }
    if (calm && glints.length < 6 && Math.random() < 0.09 && grains.length > 0) {
      const at = grains[Math.floor(Math.random() * grains.length)]!;
      if (time > at.born + at.life) {
        const size = text.size * (0.22 + Math.random() * 0.34);
        glints.push({ x: at.x, y: at.y, age: 0, life: 34 + Math.random() * 26, size });
      }
    }
  };

  /** Draws the strip [from, to] of one line from `source`. */
  const strip = (source: HTMLCanvasElement, line: number, from: number, to: number) => {
    const row = text.lines[line]!;
    const a = clamp(from, text.x, text.x + text.width);
    const b = clamp(to, text.x, text.x + text.width);
    if (b - a < 0.2) return;
    const kx = source.width / text.width;
    const ky = source.height / text.height;
    const top = row.top;
    const tall = row.bottom - row.top;
    ctx.drawImage(
      source,
      (a - text.x) * kx,
      (top - text.y) * ky,
      (b - a) * kx,
      tall * ky,
      a,
      top,
      b - a,
      tall,
    );
  };

  /** Solid on one side of `front`, crumbling to dust across `band`. */
  const metal = (line: number, front: number, band: number, leaving: boolean) => {
    const slice = band / (GRAIN_LEVELS - 1);
    const solid = text.grains[GRAIN_LEVELS - 1]!;
    if (leaving) strip(solid, line, front, Number.MAX_VALUE);
    else strip(solid, line, 0, front - band);
    for (let level = 0; level < GRAIN_LEVELS - 1; level += 1) {
      const from = front - band + slice * (leaving ? level : GRAIN_LEVELS - 2 - level);
      strip(text.grains[level]!, line, from, from + slice);
    }
  };

  /** The light follows the metal with a long soft edge. */
  const shine = (glow: HTMLCanvasElement, front: number) => {
    const slices = 14;
    const wide = text.size * 2.4;
    const whole = text.width / slices;
    for (let i = 0; i < slices; i += 1) {
      const from = text.x + i * whole;
      const alpha = 0.55 * clamp((front - from) / wide, 0, 1);
      if (alpha <= 0) break;
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        glow,
        (i * glow.width) / slices,
        0,
        glow.width / slices,
        glow.height,
        from,
        text.y,
        whole,
        text.height,
      );
    }
  };

  const drawText = () => {
    const band = text.size * 1.1;
    const { x, width: wide, size } = text;
    if (time > blowAt) {
      const front = x + ((time - blowAt) / BLOW_STEPS) * (wide + band);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.55 * clamp(1 - (time - blowAt) / BLOW_STEPS, 0, 1);
      for (const glow of text.glows) ctx.drawImage(glow, x, text.y, wide, text.height);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      for (let line = 0; line < text.lines.length; line += 1) metal(line, front, band, true);
      return;
    }
    for (const [line, row] of text.lines.entries()) {
      const u = (time - LAG - lineStart(line)) / lineSteps();
      if (u <= 0) continue;
      const front = row.left + u * (row.right - row.left + band);
      ctx.globalCompositeOperation = "lighter";
      shine(text.glows[line]!, front);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      metal(line, front, band, false);

      // Still glowing where it has just closed, and one slow sheen over the finished word.
      const sheen = row.left - size + ((time - written() - LAG - 26) / 62) * (wide + size * 2);
      const cool = front - band * 1.1;
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 9; i += 1) {
        const at = (i + 0.5) / 9;
        const w = size / 9;
        if (u < 2) {
          ctx.globalAlpha = 0.6 * Math.sin(at * Math.PI) ** 2;
          strip(text.bright, line, cool - size / 2 + i * w, cool - size / 2 + (i + 1) * w);
        }
        ctx.globalAlpha = 0.55 * Math.sin(at * Math.PI) ** 2;
        strip(text.bright, line, sheen + i * w, sheen + (i + 1) * w);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }
  };

  const drawGrains = () => {
    const blowing = time > blowAt;
    const gale = text.size * 0.011;
    for (const [tone, color] of palette.entries()) {
      ctx.fillStyle = color;
      for (let i = tone; i < grains.length; i += palette.length) {
        const grain = grains[i]!;
        const age = time - grain.born;
        if (age < 0) continue;
        let { x, y, size } = grain;
        let alpha: number;
        const gone = blowing ? time - blowAt - grain.leaves : 0;
        if (gone > 0) {
          const t = gone / 78;
          if (t >= 1) continue;
          const lift = gone * gale * grain.wind;
          x += lift * (0.6 + t * 2.6) + Math.sin(gone * 0.07 + grain.phase) * lift * 0.32;
          y +=
            -lift * (0.35 + t * 0.7) +
            Math.sin(gone * 0.055 + grain.phase + x / text.size) * text.size * 0.34 * t;
          size *= 1.25;
          alpha = (1 - t) ** 0.9;
        } else if (age < grain.life) {
          const t = age / grain.life;
          const settle = t * t * (3 - 2 * t);
          const loose = Math.sin(t * Math.PI);
          const turn = grain.phase + t * 4.4;
          x =
            grain.ox + (x - grain.ox) * settle + loose * (grain.bx + Math.cos(turn) * grain.swirl);
          y =
            grain.oy + (y - grain.oy) * settle + loose * (grain.by + Math.sin(turn) * grain.swirl);
          size *= 1.3;
          alpha = 0.55 + 0.45 * Math.sin(age * 0.5 + grain.phase);
        } else {
          // At rest only a few catch the light at a time.
          alpha = Math.sin(time * 0.06 + grain.phase * 9) * 2.4 - 1.6;
          if (alpha <= 0) continue;
        }
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }
  };

  const drawFlakes = () => {
    ctx.lineCap = "round";
    for (const [i, flake] of flakes.entries()) {
      const fade = 1 - flake.age / flake.life;
      ctx.globalAlpha = fade * (0.55 + 0.45 * Math.sin(flake.age * 0.7 + i));
      const color = palette[fade > 0.72 ? 3 : 1 + (i % 2)]!;
      ctx.strokeStyle = color;
      ctx.lineWidth = flake.size;
      ctx.beginPath();
      ctx.moveTo(flake.x, flake.y);
      ctx.lineTo(flake.x - flake.vx * 2.2, flake.y - flake.vy * 2.2 + 0.01);
      ctx.stroke();
    }
  };

  const drawMotes = () => {
    ctx.fillStyle = palette[2]!;
    for (const mote of motes) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 0.03 + mote.phase);
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.size / 2, 0, TAU);
      ctx.fill();
    }
  };

  const sprite = (image: HTMLCanvasElement, at: Point, size: number, alpha: number) => {
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(image, at.x - size / 2, at.y - size / 2, size, size);
  };

  const render = () => {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(backdrop, 0, 0, width, height);
    drawMotes();
    ctx.globalAlpha = 1;
    drawText();
    ctx.globalCompositeOperation = "lighter";
    drawGrains();
    drawFlakes();
    for (const star of glints) {
      const swell = Math.sin((star.age / star.life) * Math.PI);
      sprite(glint, star, star.size * (0.5 + swell * 0.7), swell);
    }
    const fade = clamp((written() + 16 - time) / 16, 0, 1) * clamp(time / 8, 0, 1);
    if (fade > 0) {
      const at = sparkAt(time);
      const flicker = 0.88 + 0.12 * Math.sin(time * 1.7);
      sprite(halo, at, text.size * 2.6 * flicker, fade);
      sprite(glint, at, text.size * 1.15 * flicker, fade);
    }
    if (held && options().interactive) {
      sprite(halo, held, scale * 130, 0.5);
      sprite(glint, held, scale * 56, 0.9);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const events = new AbortController();
  const { signal } = events;
  const move = (event: PointerEvent) => {
    // A stopped scene would only save the dust up and throw it all at once later.
    if (!options().interactive || options().stopped) return;
    const at = pointer(event);
    const speed = held ? Math.hypot(at.x - held.x, at.y - held.y) : 0;
    held = at;
    shed(at, clamp(Math.round(speed / 6), 1, 8), 0.7);
  };
  canvas.addEventListener("pointermove", move, { signal });
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      move(event);
      // A tap blows the finished phrase away at once.
      if (held && time < blowAt && blowAt !== Number.POSITIVE_INFINITY) {
        blowAt = time;
      }
    },
    { signal },
  );
  const leave = () => {
    held = null;
  };
  canvas.addEventListener("pointerleave", leave, { signal });
  canvas.addEventListener("pointercancel", leave, { signal });

  theme();
  compose(true);
  const stop = loop(step, { render, warmup: still ? written() + LAG + 48 : HEAD_START });
  const { repaint } = options();
  repaint.current = () => {
    theme();
    render();
  };
  return () => {
    stop();
    repaint.current = null;
    events.abort();
  };
};
