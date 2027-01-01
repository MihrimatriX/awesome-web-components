import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, rand, TAU } from "../core/utils";

/** Written by the button's event handlers, read by the scene every step. */
export interface BubbleInput {
  /** Under the pointer, or just tapped. */
  hovered: boolean;
  /** Focused with the keyboard. */
  focused: boolean;
  /** Pointer position in the box, or null while there is none. */
  x: number | null;
  y: number;
  /** Bubbles to let out after a press. */
  burst: number;
  /** Set by the scene: redraws a canvas that is standing still. */
  refresh?: () => void;
}

export interface BubbleOptions {
  input: BubbleInput;
  button: () => HTMLElement | null;
  label: string;
  colors: readonly string[];
  count: number;
  demo: boolean;
}

interface Disc {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  /** Shrinks to nothing when the disc leaves and grows back when a new one wells up. */
  scale: number;
  phase: number;
  /** Place in the cluster round the pointer, 0 (middle) to 1. */
  rank: number;
  color: number;
}

interface Escaped {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  life: number;
  phase: number;
  color: number;
}

const SPRITE_SIZE = 160;
const POP_STEPS = 16;
/** Steps until bubbles of the first burst hang all round the button. */
const STILL_STEPS = 80;
const DEMO_BURST_EVERY = 74;

function createSprite(draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2);
    ctx.scale(SPRITE_SIZE / 2, SPRITE_SIZE / 2);
    draw(ctx);
  }
  return canvas;
}

const alpha = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

/** Resolves any CSS colour, so an invalid one cannot throw inside a gradient. */
function safeColor(ctx: CanvasRenderingContext2D, color: string): string {
  ctx.fillStyle = "#ffffff";
  ctx.fillStyle = color;
  return String(ctx.fillStyle);
}

/** A soft disc inside the button: lit from the top left, with a faint rim so overlaps read. */
const discSprite = (color: string) =>
  createSprite((ctx) => {
    const base = safeColor(ctx, color);
    const fill = ctx.createRadialGradient(-0.42, -0.5, 0.05, 0, 0, 1.05);
    fill.addColorStop(
      0,
      `color-mix(in srgb, color-mix(in srgb, ${base} 76%, white) 78%, transparent)`,
    );
    fill.addColorStop(0.6, alpha(base, 66));
    fill.addColorStop(1, alpha(base, 74));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, 0.97, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.arc(0, 0, 0.945, 0, TAU);
    ctx.stroke();
  });

/** A bubble in the open: a thin coloured skin with a window of light on it. */
const bubbleSprite = (color: string) =>
  createSprite((ctx) => {
    const base = safeColor(ctx, color);
    const skin = ctx.createRadialGradient(0.12, 0.16, 0.2, 0, 0, 0.94);
    skin.addColorStop(0, alpha(base, 16));
    skin.addColorStop(0.72, alpha(base, 36));
    skin.addColorStop(1, alpha(base, 88));
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 0, 0.94, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineCap = "round";
    ctx.lineWidth = 0.11;
    ctx.beginPath();
    ctx.arc(0, 0, 0.7, TAU * 0.54, TAU * 0.68);
    ctx.stroke();
    ctx.lineWidth = 0.06;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, 0.76, TAU * 0.06, TAU * 0.17);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.arc(-0.24, -0.66, 0.06, 0, TAU);
    ctx.fill();
  });

export const setupBubbles: CanvasSetup<BubbleOptions> = ({
  ctx,
  width,
  height,
  dpr,
  density,
  options,
  loop,
}) => {
  const body = { x: width / 2, y: height / 2, w: width * 0.4, h: 60, corner: 30 };
  let measured: string | null = null;
  let painted: readonly string[] | null = null;
  let discSprites: HTMLCanvasElement[] = [];
  let bubbleSprites: HTMLCanvasElement[] = [];
  const discs: Disc[] = [];
  const escaped: Escaped[] = [];

  let tick = 0;
  let gather = 0;
  const focus = { x: width / 2, y: height / 2 };
  let demoClock = 0;

  const measure = () => {
    measured = options().label;
    const button = options().button();
    if (!button) return;
    body.w = button.offsetWidth;
    body.h = button.offsetHeight;
    body.x = button.offsetLeft + body.w / 2;
    body.y = button.offsetTop + body.h / 2;
    body.corner = Number.parseFloat(getComputedStyle(button).borderTopLeftRadius) || body.h / 2;
    discs.length = 0;
  };

  const addDisc = (index: number, total: number, scale: number) => {
    // Many small ones and a few big ones look livelier than an even mix.
    const size = 0.15 + ((index * 0.618) % 1) ** 1.9 * 0.34;
    discs.push({
      x: body.x + rand(-0.5, 0.5) * body.w,
      y: body.y + rand(-0.5, 0.5) * body.h,
      vx: 0,
      vy: 0,
      radius: body.h * size,
      scale,
      phase: rand(0, TAU),
      rank: ((index * 7) % total) / total,
      color: index,
    });
  };

  const letOut = (amount: number, x: number, y: number) => {
    for (let i = 0; i < amount; i += 1) {
      // Spread over the whole turn, flatter than a circle so they clear the wide button.
      const angle = ((i + rand(0.1, 0.9)) / amount) * TAU;
      const force = body.h * rand(0.03, 0.1);
      const startX = clamp(
        x + Math.cos(angle) * body.w * 0.3,
        body.x - body.w / 2,
        body.x + body.w / 2,
      );
      escaped.push({
        x: startX,
        y: y + Math.sin(angle) * body.h * 0.35,
        vx: Math.cos(angle) * force * 1.2,
        vy: Math.sin(angle) * force,
        radius: body.h * (0.05 + rand(0, 1) ** 2 * 0.24),
        age: 0,
        life: rand(90, 240),
        phase: rand(0, TAU),
        color: Math.floor(rand(0, 60)),
      });
    }
    // The ones that left are missing inside until new ones well up.
    for (let i = 0; i < Math.min(discs.length, amount * 0.5); i += 1) {
      const disc = discs[Math.floor(rand(0, discs.length))]!;
      disc.scale = 0;
      disc.x = body.x + rand(-0.48, 0.48) * body.w;
      disc.y = body.y + body.h * 0.5;
      disc.vx = 0;
      disc.vy = 0;
    }
    for (const disc of discs) {
      const dx = disc.x - x;
      const dy = disc.y - y;
      const distance = Math.hypot(dx, dy) || 1;
      disc.vx += (dx / distance) * body.h * rand(0.05, 0.13);
      disc.vy += (dy / distance) * body.h * rand(0.02, 0.07);
    }
  };

  const step = () => {
    const { input, label, count, demo } = options();
    if (measured !== label) measure();
    tick += 1;
    const total = Math.max(6, Math.round(count * (0.6 + density * 0.4)));
    while (discs.length < total) addDisc(discs.length, total, tick < 2 ? 1 : 0);
    if (discs.length > total) discs.length = total;

    const active = input.hovered || input.focused;
    const pointing = input.hovered && input.x !== null;
    const aimX = pointing
      ? input.x!
      : body.x + Math.sin(tick * 0.017) * (body.w / 2 - body.h * 0.45) * (active || demo ? 1 : 0);
    const aimY = pointing ? input.y : body.y + Math.sin(tick * 0.031) * body.h * 0.16;
    focus.x += (clamp(aimX, body.x - body.w / 2, body.x + body.w / 2) - focus.x) * 0.16;
    focus.y += (clamp(aimY, body.y - body.h / 2, body.y + body.h / 2) - focus.y) * 0.16;
    gather += ((active ? 1 : demo ? 0.8 : 0) - gather) * 0.05;

    if (demo) {
      demoClock += 1;
      if (demoClock % DEMO_BURST_EVERY === 44) letOut(11, focus.x, focus.y);
    }
    if (input.burst > 0) {
      letOut(input.burst, focus.x, focus.y);
      input.burst = 0;
    }

    for (const disc of discs) {
      disc.scale = Math.min(1, disc.scale + 0.014);
      const wander = disc.phase + tick * 0.011;
      // Left alone they rise slowly and come back in from below.
      const calm = 1 - gather;
      disc.vx += Math.sin(wander * 1.3 + disc.y * 0.02) * body.h * 0.00028;
      disc.vy += Math.cos(wander + disc.x * 0.02) * body.h * 0.00022 - body.h * 0.0001 * calm;

      if (gather > 0.01) {
        const orbit = (0.1 + disc.rank * 0.8) * body.h;
        const angle = disc.phase + tick * (0.022 - disc.rank * 0.012);
        const pull = gather * (0.0085 - disc.rank * 0.0045);
        disc.vx += (focus.x + Math.cos(angle) * orbit * 1.3 - disc.x) * pull;
        disc.vy += (focus.y + Math.sin(angle) * orbit * 0.42 - disc.y) * pull;
      }
      disc.vx *= 0.94;
      disc.vy *= 0.94;
      disc.x += disc.vx;
      disc.y += disc.vy;

      const reach = disc.radius * 0.5;
      const left = body.x - body.w / 2 - reach;
      const right = body.x + body.w / 2 + reach;
      if (disc.x < left) disc.vx += (left - disc.x) * 0.02;
      if (disc.x > right) disc.vx += (right - disc.x) * 0.02;
      if (disc.y > body.y + body.h / 2 + reach) disc.vy -= body.h * 0.0012;
      if (disc.y < body.y - body.h / 2 - disc.radius) {
        disc.y = body.y + body.h / 2 + disc.radius;
        disc.x = body.x + rand(-0.48, 0.48) * body.w;
      }
    }

    for (let i = escaped.length - 1; i >= 0; i -= 1) {
      const bubble = escaped[i]!;
      bubble.age += 1;
      if (bubble.age > bubble.life + POP_STEPS) {
        escaped.splice(i, 1);
        continue;
      }
      if (bubble.age > bubble.life) continue;
      bubble.vx = bubble.vx * 0.958 + Math.sin(bubble.phase + bubble.age * 0.05) * body.h * 0.0006;
      bubble.vy = bubble.vy * 0.958 - body.h * 0.00042;
      bubble.x += bubble.vx;
      bubble.y += bubble.vy;
      if (bubble.y < bubble.radius * 1.3) bubble.age = Math.max(bubble.age, bubble.life);
    }
  };

  const drawPop = (bubble: Escaped, colors: readonly string[]) => {
    const t = (bubble.age - bubble.life) / POP_STEPS;
    const size = bubble.radius * (1 + 0.55 * (1 - (1 - t) ** 2));
    ctx.globalAlpha = (1 - t) * 0.9;
    ctx.strokeStyle = colors[bubble.color % colors.length]!;
    ctx.lineWidth = Math.max(1, bubble.radius * 0.2 * (1 - t));
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const angle = bubble.phase + (i / 7) * TAU;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const inner = size * (0.9 + t * 0.2);
      const outer = size * (1.15 + t * 0.2);
      ctx.moveTo(bubble.x + cos * inner, bubble.y + sin * inner);
      ctx.lineTo(bubble.x + cos * outer, bubble.y + sin * outer);
    }
    ctx.stroke();
  };

  const render = () => {
    const { colors } = options();
    if (painted !== colors) {
      painted = colors;
      discSprites = colors.map(discSprite);
      bubbleSprites = colors.map(bubbleSprite);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    // Layout sizes are rounded; a hair less keeps the discs inside the painted edge.
    ctx.roundRect(
      body.x - body.w / 2 + 1,
      body.y - body.h / 2 + 1,
      body.w - 2,
      body.h - 2,
      body.corner,
    );
    ctx.clip();
    for (const disc of discs) {
      if (disc.scale <= 0) continue;
      const ease = 1 - (1 - disc.scale) ** 3;
      const size = disc.radius * ease * (1 + Math.sin(disc.phase + tick * 0.03) * 0.06);
      ctx.drawImage(
        discSprites[disc.color % discSprites.length]!,
        disc.x - size,
        disc.y - size,
        size * 2,
        size * 2,
      );
    }
    ctx.restore();

    for (const bubble of escaped) {
      if (bubble.age > bubble.life) {
        drawPop(bubble, colors);
        continue;
      }
      // Wobbles like jelly just after it breaks free.
      const wobble = Math.sin(bubble.age * 0.42) * 0.16 * Math.max(0, 1 - bubble.age / 45);
      const grow = Math.min(1, 0.35 + bubble.age / 14);
      const rx = bubble.radius * grow * (1 + wobble);
      const ry = bubble.radius * grow * (1 - wobble);
      ctx.globalAlpha = 1;
      ctx.drawImage(
        bubbleSprites[bubble.color % bubbleSprites.length]!,
        bubble.x - rx,
        bubble.y - ry,
        rx * 2,
        ry * 2,
      );
    }
    ctx.globalAlpha = 1;
  };

  const { input, demo } = options();
  const settle = () => {
    for (let i = 0; i < STILL_STEPS; i += 1) step();
  };
  input.refresh = () => {
    if (measured !== options().label) settle();
    render();
  };
  const stop = loop(step, { render, warmup: demo ? STILL_STEPS : 40 });
  return () => {
    stop();
    input.refresh = undefined;
  };
};
