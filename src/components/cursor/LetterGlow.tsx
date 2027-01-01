"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, type Point, seededRandom, toNumber } from "../core/utils";
import { type Glyphs, layoutMessage, makeGlyphs, makePlate } from "./LetterGlowText";

export interface LetterGlowProps extends CanvasEffectProps, InteractiveProps {
  /** The hidden sentence. It is wrapped over as many rows as it needs. @default "SOME WORDS ONLY APPEAR WHEN YOU COME CLOSE" */
  message?: string;
  /** Colour of the letters and their glow. @default "#2fe6d6" */
  color?: string;
  /** Colour the hidden sentence lights up in. @default "#ffc95c" */
  messageColor?: string;
  /** Letter size in px on a medium box; smaller boxes get smaller letters. @default 30 */
  size?: number;
  /** How far the pointer reaches, in letters. @default 5.5 */
  reach?: number;
  /** Seconds a found letter keeps glowing. @default 5 */
  hold?: number;
  /** Colour of the page. @default "#07141c" */
  background?: string;
  /** Called when a visitor has the whole sentence glowing at once. */
  onReveal?: () => void;
}

interface LetterGlowOptions {
  message: string;
  color: string;
  messageColor: string;
  size: number;
  reach: number;
  hold: number;
  background: string;
  interactive: boolean;
  onReveal?: () => void;
  /** Filled in by the scene, so a still component can show changed props. */
  repaint: RefObject<(() => void) | null>;
}

interface Letter {
  char: string;
  x: number;
  y: number;
  /** Offset from home and its speed. */
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  heat: number;
  tone: number;
  /** Place in the hidden sentence, or -1. */
  order: number;
  /** Steps the letter of the sentence keeps glowing, and how bright it is now. */
  held: number;
  lit: number;
  hop: number;
  active: boolean;
}

interface Wave extends Point {
  age: number;
}

/** Spring pull per step: letters of the page swing loosely, the sentence holds its place. */
const LOOSE = 0.045;
const FIRM = 0.16;
const IDLE_STEPS = 140;
const WAVE_STEPS = 46;
/** Steps the demo takes to read one row of the sentence. */
const ROW_STEPS = 74;
const ROAM_STEPS = 190;
/** Width of the patch behind a letter of the sentence, in letter sizes. */
const PLATE_SIZE = 1.5;

const setupLetterGlow: CanvasSetup<LetterGlowOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  scale,
  options,
  pointer,
  still,
}) => {
  const first = options();
  const plan = layoutMessage(first.message, w, h, Math.max(10, first.size * scale));
  const { size, cols, rows, cellW, cellH } = plan;
  const left = (w - cols * cellW) / 2;
  const top = (h - rows * cellH) / 2;
  const plain: Glyphs = makeGlyphs(size, dpr, first.color, 0);
  const glow: Glyphs = makeGlyphs(size, dpr, first.color, 0.55);
  const gold: Glyphs = makeGlyphs(size, dpr, first.messageColor, 0.7);
  const core: Glyphs = makeGlyphs(size, dpr, "#ffffff", 0);

  const random = seededRandom(29);
  const lower = /\p{Ll}/u.test(first.message);
  const alphabet = [
    ...(lower ? "abcdefghijklmnoprstuvwxyz0123456789" : "ABCDEFGHIJKLMNOPRSTUVWXYZ"),
  ];
  const anyChar = () => alphabet[Math.floor(random() * alphabet.length)]!;

  // Resting letters live in one picture; only the ones that move are drawn one by one.
  const page = document.createElement("canvas");
  page.width = canvas.width;
  page.height = canvas.height;
  const pageCtx = page.getContext("2d") as CanvasRenderingContext2D;
  pageCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const drawGlyph = (c: CanvasRenderingContext2D, set: Glyphs, letter: Letter, grow = 1) => {
    const side = set.side * grow;
    c.drawImage(set.get(letter.char), -side / 2, -side / 2, side, side);
  };
  const settle = (letter: Letter) => {
    pageCtx.save();
    pageCtx.translate(letter.x, letter.y);
    pageCtx.globalAlpha = letter.tone;
    drawGlyph(pageCtx, plain, letter);
    pageCtx.restore();
  };
  const lift = (letter: Letter) => {
    pageCtx.clearRect(letter.x - cellW / 2, letter.y - cellH / 2, cellW, cellH);
  };

  const letters: Letter[] = [];
  const sentence: Letter[] = [];
  const active: Letter[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const hidden = plan.chars.get(row * cols + col);
      const letter: Letter = {
        char: hidden ?? anyChar(),
        x: left + (col + 0.5) * cellW,
        y: top + (row + 0.5) * cellH,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        turn: 0,
        spin: (random() - 0.5) * 2,
        heat: 0,
        tone: 0.13 + random() ** 2 * 0.2,
        order: -1,
        held: 0,
        lit: 0,
        hop: 0,
        active: false,
      };
      if (hidden) {
        letter.order = sentence.length;
        sentence.push(letter);
      }
      letters.push(letter);
      settle(letter);
    }
  }

  const backdrop = ctx.createRadialGradient(
    w / 2,
    h * 0.42,
    0,
    w / 2,
    h * 0.42,
    Math.hypot(w, h) * 0.62,
  );
  backdrop.addColorStop(0, "rgba(120,210,255,.11)");
  backdrop.addColorStop(0.55, "rgba(0,0,0,0)");
  backdrop.addColorStop(1, "rgba(0,0,0,.5)");

  const wake = (letter: Letter) => {
    if (letter.active) return;
    letter.active = true;
    active.push(letter);
    lift(letter);
  };

  const at = { x: w * 0.12, y: h * 0.3, power: 0 };
  const target = { x: at.x, y: at.y, on: true };
  const waves: Wave[] = [];
  let idle = IDLE_STEPS;
  let tour = 0;
  let complete = 0;
  let posing = still;

  /** The demo reads the sentence row by row, then roams over the page. */
  const wander = (t: number): Point => {
    const reading = plan.lines.length * ROW_STEPS;
    const at = t % (reading + ROAM_STEPS);
    if (at < reading) {
      const index = Math.floor(at / ROW_STEPS);
      const line = plan.lines[index]!;
      const part = (at % ROW_STEPS) / ROW_STEPS;
      const along = index % 2 === 0 ? part : 1 - part;
      return {
        x: left + (line.col - 1.5 + along * (line.length + 3)) * cellW,
        y: top + (line.row + 0.5 + Math.sin(part * 6.28) * 0.7) * cellH,
      };
    }
    const part = ((at - reading) / ROAM_STEPS) * Math.PI * 2;
    return {
      x: w * (0.5 + 0.38 * Math.cos(part + (plan.lines.length % 2 === 0 ? Math.PI : 0))),
      y: h * (0.5 + 0.36 * Math.sin(part * 2)),
    };
  };

  const pushAround = (x: number, y: number, radius: number, vx: number, vy: number) => {
    const c0 = Math.max(0, Math.floor((x - radius - left) / cellW));
    const c1 = Math.min(cols - 1, Math.floor((x + radius - left) / cellW));
    const r0 = Math.max(0, Math.floor((y - radius - top) / cellH));
    const r1 = Math.min(rows - 1, Math.floor((y + radius - top) / cellH));
    for (let row = r0; row <= r1; row += 1) {
      for (let col = c0; col <= c1; col += 1) {
        const letter = letters[row * cols + col]!;
        const dx = letter.x - x;
        const dy = letter.y - y;
        const d = Math.hypot(dx, dy);
        if (d >= radius) continue;
        const near = (1 - d / radius) * at.power;
        if (near < 0.02) continue;
        wake(letter);
        letter.heat += (Math.min(1, near * 1.7) - letter.heat) * 0.22;
        if (letter.order >= 0) {
          if (near > 0.1) letter.held = Math.max(letter.held, options().hold * 60);
          continue;
        }
        // Outwards, plus a share of the pointer's own speed: a fast sweep sprays them.
        // The push grows evenly towards the pointer, so the letters spread over the whole
        // reach instead of piling up in a ring; `spin` scatters them off their rows.
        const force = near * radius * LOOSE * (0.24 + letter.spin * 0.12);
        const aside = near * radius * LOOSE * letter.spin * 0.1;
        const inverse = 1 / Math.max(d, size * 0.3);
        letter.vx += (dx * force - dy * aside) * inverse + vx * near * 0.05;
        letter.vy += (dy * force + dx * aside) * inverse + vy * near * 0.05;
      }
    }
  };

  const runWaves = () => {
    for (let i = waves.length - 1; i >= 0; i -= 1) {
      const wave = waves[i]!;
      wave.age += 1;
      if (wave.age > WAVE_STEPS) {
        waves.splice(i, 1);
        continue;
      }
      const fade = 1 - wave.age / WAVE_STEPS;
      const front = wave.age * size * 0.42;
      const band = size * 1.5;
      for (const letter of letters) {
        const dx = letter.x - wave.x;
        const dy = letter.y - wave.y;
        const d = Math.hypot(dx, dy);
        const hit = 1 - Math.abs(d - front) / band;
        if (hit <= 0) continue;
        wake(letter);
        letter.heat = Math.max(letter.heat, hit * fade);
        if (letter.order >= 0) letter.held = Math.max(letter.held, options().hold * 60 * 0.6);
        const kick = (hit * fade * size * 0.07) / Math.max(1, d);
        letter.vx += dx * kick;
        letter.vy += dy * kick;
      }
    }
  };

  const step = () => {
    const live = options();
    const byHand = live.interactive && idle < IDLE_STEPS;
    if (posing) Object.assign(target, { x: w * 0.77, y: h * 0.7, on: true });
    else if (!byHand) {
      tour += 1;
      Object.assign(target, wander(tour), { on: true });
    } else if (!target.on) idle += 1;

    const follow = byHand ? 0.32 : 0.16;
    const vx = (target.x - at.x) * follow;
    const vy = (target.y - at.y) * follow;
    at.x += vx;
    at.y += vy;
    at.power += ((target.on ? 1 : 0) - at.power) * 0.1;
    if (at.power > 0.02) pushAround(at.x, at.y, live.reach * cellW, vx, vy);
    runWaves();

    // Now and then a resting letter changes, so the page never looks printed.
    if (!posing && random() < 0.16) {
      const letter = letters[Math.floor(random() * letters.length)]!;
      if (!letter.active && letter.order < 0) {
        lift(letter);
        letter.char = anyChar();
        settle(letter);
      }
    }

    if (complete > 0) complete += 1;
    for (let i = active.length - 1; i >= 0; i -= 1) {
      const letter = active[i]!;
      const stiff = letter.order >= 0 ? FIRM : LOOSE;
      letter.vx = (letter.vx - letter.dx * stiff) * 0.83;
      letter.vy = (letter.vy - letter.dy * stiff) * 0.83;
      letter.dx += letter.vx;
      letter.dy += letter.vy;
      letter.turn = clamp((letter.dx * letter.spin) / (size * 2.2), -1.4, 1.4);
      letter.heat *= 0.96;
      if (letter.order >= 0) {
        letter.held = Math.max(0, letter.held - 1);
        letter.lit += ((letter.held > 0 ? 1 : 0) - letter.lit) * (letter.held > 0 ? 0.14 : 0.035);
        const beat = complete > 0 ? (complete - letter.order * 1.6) / 26 : -1;
        letter.hop = beat > 0 && beat < 1 ? Math.sin(beat * Math.PI) : 0;
      }
      const moving =
        Math.abs(letter.dx) + Math.abs(letter.dy) > 0.15 ||
        Math.abs(letter.vx) + Math.abs(letter.vy) > 0.05;
      if (!moving && letter.heat < 0.03 && letter.lit < 0.012 && letter.held <= 0) {
        letter.active = false;
        Object.assign(letter, { dx: 0, dy: 0, vx: 0, vy: 0, turn: 0, heat: 0, lit: 0 });
        settle(letter);
        active[i] = active[active.length - 1]!;
        active.pop();
      }
    }

    if (sentence.length > 0) {
      const found = sentence.every((letter) => letter.lit > 0.9);
      if (found && complete === 0) {
        complete = 1;
        // The finished sentence stays a little longer, so there is time to read it.
        for (const letter of sentence) letter.held = Math.max(letter.held, live.hold * 60 * 0.8);
        if (byHand) live.onReveal?.();
      } else if (complete > 60 && sentence.every((letter) => letter.lit < 0.5)) complete = 0;
    }
  };

  let plateColor = "";
  let plate: HTMLCanvasElement | null = null;

  /** Moves the canvas to where a letter is now and returns how much it has grown. */
  const reachFor = (letter: Letter): number => {
    const { heat, lit } = letter;
    const cos = Math.cos(letter.turn) * dpr;
    const sin = Math.sin(letter.turn) * dpr;
    ctx.setTransform(
      cos,
      sin,
      -sin,
      cos,
      (letter.x + letter.dx) * dpr,
      (letter.y + letter.dy - (heat * 0.18 + letter.hop * 0.34) * size) * dpr,
    );
    return letter.order >= 0
      ? 1 + lit * 0.16 + heat * 0.18 + letter.hop * 0.4
      : 1 + heat * (0.38 + letter.spin * 0.3);
  };

  const render = () => {
    if (options().background !== plateColor) {
      plateColor = options().background;
      plate = makePlate(size, dpr, plateColor);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = options().background;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(page, 0, 0, w, h);

    ctx.globalCompositeOperation = "lighter";
    if (at.power > 0.02) {
      const radius = options().reach * cellW * 1.15;
      ctx.save();
      ctx.globalAlpha = at.power * 0.2;
      ctx.translate(at.x, at.y);
      const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      pool.addColorStop(0, options().color);
      pool.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = pool;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    }

    for (const letter of active) {
      if (letter.order >= 0) continue;
      const { heat } = letter;
      const grow = reachFor(letter);
      const rest = letter.tone * (1 - heat);
      if (rest > 0.01) {
        ctx.globalAlpha = rest;
        drawGlyph(ctx, plain, letter, grow);
      }
      ctx.globalAlpha = Math.min(1, heat * 1.25);
      // The halo of a nearly cold letter cannot be seen, and is the costly part to draw.
      drawGlyph(ctx, heat > 0.12 ? glow : plain, letter, grow);
      ctx.globalAlpha = heat * heat * 0.6;
      if (ctx.globalAlpha > 0.05) drawGlyph(ctx, core, letter, grow);
    }

    // The sentence lies on top, each letter on a soft patch of page: scattered letters
    // drift across the rows and would glow right through the words.
    ctx.globalCompositeOperation = "source-over";
    for (const letter of sentence) {
      if (!plate || letter.lit < 0.02) continue;
      const side = size * PLATE_SIZE * reachFor(letter);
      ctx.globalAlpha = letter.lit * 0.9;
      ctx.drawImage(plate, -side / 2, -side / 2, side, side);
    }
    ctx.globalCompositeOperation = "lighter";
    for (const letter of sentence) {
      if (!letter.active) continue;
      const { heat, lit } = letter;
      const grow = reachFor(letter);
      const rest = letter.tone * (1 - Math.max(heat, lit));
      if (rest > 0.01) {
        ctx.globalAlpha = rest;
        drawGlyph(ctx, plain, letter, grow);
      }
      ctx.globalAlpha = lit;
      if (lit > 0.01) drawGlyph(ctx, gold, letter, grow);
      ctx.globalAlpha = clamp(lit * 0.25 + heat * 0.35 * lit + letter.hop * 0.6, 0, 1);
      if (ctx.globalAlpha > 0.05) drawGlyph(ctx, core, letter, grow);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
  };

  const onMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    const point = pointer(event);
    if (at.power < 0.05) Object.assign(at, point);
    Object.assign(target, point, { on: true });
    idle = 0;
  };
  const onLeave = () => {
    target.on = false;
  };
  const onClick = (event: MouseEvent) => {
    if (!options().interactive) return;
    if (waves.length > 3) waves.shift();
    waves.push({ ...pointer(event as PointerEvent), age: 0 });
  };
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onMove, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });
  canvas.addEventListener("click", onClick, { signal });

  if (still) {
    // The one frame people with reduced motion get shows the sentence already found.
    Object.assign(at, { x: w * 0.62, y: h * 0.62, power: 1 });
    for (const letter of sentence) {
      wake(letter);
      letter.held = options().hold * 60 + 90;
    }
    complete = 1000;
  }
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: still ? 70 : 1 });
  posing = false;

  return () => {
    stop();
    events.abort();
    if (repaint.current === render) repaint.current = null;
  };
};

const DEFAULT_MESSAGE = "SOME WORDS ONLY APPEAR WHEN YOU COME CLOSE";

/** A page of dim letters that lift, scatter and glow at the pointer, with a sentence hidden among them. */
export function LetterGlow({
  message = DEFAULT_MESSAGE,
  color = "#2fe6d6",
  messageColor = "#ffc95c",
  size = 30,
  reach = 5.5,
  hold = 5,
  background = "#07141c",
  interactive = true,
  onReveal,
  ...rest
}: LetterGlowProps) {
  const letterSize = toNumber(size, 30, 12, 80);
  const reachNow = toNumber(reach, 5.5, 2, 14);
  const repaint = useRef<(() => void) | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a paused canvas has no loop to pick these up
  useEffect(() => {
    repaint.current?.();
  }, [background, reachNow]);

  return (
    <CanvasHost
      {...rest}
      setup={setupLetterGlow}
      options={{
        message,
        color,
        messageColor,
        size: letterSize,
        reach: reachNow,
        hold: toNumber(hold, 5, 0.5, 60),
        background,
        interactive: Boolean(interactive),
        onReveal,
        repaint,
      }}
      resetKey={`${message}|${color}|${messageColor}|${letterSize}`}
      followsPointer={Boolean(interactive)}
      defaultHeight={400}
      label={
        message ? `A page of letters hiding the sentence: ${message}` : "A page of glowing letters"
      }
    />
  );
}
