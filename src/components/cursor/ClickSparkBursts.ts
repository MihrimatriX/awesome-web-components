import { clamp, TAU } from "../core/utils";

export type ClickSparkVariant = "party" | "spark" | "pulse" | "confetti" | "firework";

export const VARIANTS: readonly ClickSparkVariant[] = [
  "party",
  "spark",
  "pulse",
  "confetti",
  "firework",
];

type PieceKind = "rect" | "disc" | "hoop" | "curl" | "triangle";

interface Piece {
  /** Steps to wait before it appears. */
  delay: number;
  life: number;
  x: number;
  y: number;
  angle: number;
  /** How far it flies, in px. */
  far: number;
  /** Air drag: higher stops sooner. */
  drag: number;
  /** Fall per step², in px. */
  fall: number;
  size: number;
  color: string;
}

interface Confetto extends Piece {
  kind: PieceKind;
  spin: number;
  flip: number;
  sway: number;
}

interface Ray extends Piece {
  inner: number;
}

interface Ring {
  delay: number;
  life: number;
  from: number;
  to: number;
  width: number;
  color: string;
  filled: boolean;
}

/** One click's worth of pieces. Every frame is computed from `age`, so it can start anywhere. */
export interface Burst {
  x: number;
  y: number;
  age: number;
  life: number;
  rings: Ring[];
  rays: Ray[];
  confetti: Confetto[];
  streaks: Piece[];
}

export interface BurstOptions {
  variant: ClickSparkVariant;
  colors: readonly string[];
  /** Radius of the burst in px. */
  reach: number;
  /** Multiplier for the number of pieces. */
  amount: number;
}

const KINDS: readonly PieceKind[] = ["rect", "rect", "disc", "curl", "triangle", "hoop"];

const easeOut = (t: number, power = 3) => 1 - (1 - clamp(t, 0, 1)) ** power;
const between = (low: number, high: number) => low + Math.random() * (high - low);

export function createBurst(
  x: number,
  y: number,
  { variant, colors, reach, amount }: BurstOptions,
): Burst {
  const burst: Burst = { x, y, age: 0, life: 0, rings: [], rays: [], confetti: [], streaks: [] };
  const turn = Math.floor(Math.random() * colors.length);
  const color = (index: number) => colors[(turn + index) % colors.length]!;
  const many = (count: number) => Math.max(amount > 0 ? 1 : 0, Math.round(count * amount));

  const addRing = (ring: Partial<Ring>) => {
    burst.rings.push({
      delay: 0,
      life: 34,
      from: reach * 0.06,
      to: reach * 0.7,
      width: reach * 0.1,
      color: color(0),
      filled: false,
      ...ring,
    });
  };
  const addRays = (count: number, inner: number, outer: number, width: number, mixed: boolean) => {
    for (let i = 0; i < count; i += 1) {
      const long = i % 2 === 0;
      burst.rays.push({
        delay: long ? 2 : 4,
        life: long ? 42 : 36,
        x: 0,
        y: 0,
        // The first one points straight up, like a hand-drawn spark.
        angle: (i / count) * TAU - TAU / 4,
        inner: reach * inner,
        far: reach * outer * (long ? 1 : 0.76),
        drag: 0,
        fall: 0,
        size: reach * width,
        color: color(mixed ? i : 0),
      });
    }
  };
  const addConfetti = (count: number, spread: number, upward: number) => {
    for (let i = 0; i < count; i += 1) {
      const aim =
        upward > 0
          ? -TAU / 4 + (Math.random() + Math.random() - 1) * upward
          : (i / count) * TAU + between(-0.25, 0.25);
      burst.confetti.push({
        kind: KINDS[Math.floor(Math.random() * KINDS.length)]!,
        delay: Math.random() * 3,
        life: between(84, 136),
        x: 0,
        y: 0,
        angle: aim,
        far: reach * spread * between(0.35, 1.1),
        drag: between(0.075, 0.12),
        fall: reach * between(0.00016, 0.00036),
        size: reach * between(0.045, 0.085),
        color: color(i),
        spin: between(-0.16, 0.16),
        flip: between(0.12, 0.28),
        sway: between(0, TAU),
      });
    }
  };
  const addStreaks = (
    count: number,
    cx: number,
    cy: number,
    far: number,
    delay: number,
    tint: number,
  ) => {
    for (let i = 0; i < count; i += 1) {
      burst.streaks.push({
        delay,
        life: between(40, 66),
        x: cx,
        y: cy,
        angle: (i / count) * TAU + between(-0.12, 0.12),
        far: far * between(0.72, 1.05),
        drag: 0.085,
        fall: reach * 0.00022,
        size: reach * 0.026 * (delay > 0 ? 0.75 : 1),
        color: color(tint < 0 ? i : tint),
      });
    }
  };

  if (variant === "pulse") {
    addRing({ filled: true, life: 30, to: reach * 0.32 });
    addRing({ life: 44, to: reach * 0.78, width: reach * 0.13 });
    addRing({ delay: 8, life: 48, to: reach * 0.98, width: reach * 0.07, color: color(1) });
    addRing({ delay: 17, life: 50, to: reach * 1.16, width: reach * 0.035, color: color(2) });
  } else if (variant === "spark") {
    addRing({ life: 24, to: reach * 0.3, width: reach * 0.09 });
    addRays(many(10), 0.3, 0.92, 0.062, false);
  } else if (variant === "confetti") {
    addRing({ filled: true, life: 18, to: reach * 0.26 });
    addConfetti(many(46), 1.55, 1.15);
  } else if (variant === "firework") {
    addRing({ filled: true, life: 16, to: reach * 0.3, color: color(1) });
    addStreaks(many(24), 0, 0, reach * 1.02, 0, -1);
    addStreaks(many(13), 0, 0, reach * 0.5, 2, 1);
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * TAU + between(-0.2, 0.2);
      const out = reach * between(0.8, 1);
      addStreaks(
        many(8),
        Math.cos(angle) * out,
        Math.sin(angle) * out,
        reach * 0.27,
        21 + i * 3,
        i,
      );
    }
  } else {
    addRing({ life: 40, to: reach * 0.62, width: reach * 0.15 });
    addRays(many(14), 0.42, 1, 0.05, true);
    addConfetti(many(30), 1.05, 0);
  }

  for (const list of [burst.rings, burst.rays, burst.confetti, burst.streaks]) {
    for (const { delay, life } of list) burst.life = Math.max(burst.life, delay + life);
  }
  return burst;
}

function drawRings(ctx: CanvasRenderingContext2D, { rings, age }: Burst) {
  for (const ring of rings) {
    const t = (age - ring.delay) / ring.life;
    if (t <= 0 || t >= 1) continue;
    const radius = ring.from + (ring.to - ring.from) * easeOut(t, 4);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    if (ring.filled) {
      ctx.globalAlpha = (1 - t) ** 1.4 * 0.5;
      ctx.fillStyle = ring.color;
      ctx.fill();
      continue;
    }
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = Math.max(0.2, ring.width * (1 - easeOut(t, 2)));
    ctx.stroke();
  }
}

function drawRays(ctx: CanvasRenderingContext2D, { rays, age }: Burst) {
  ctx.lineCap = "round";
  for (const ray of rays) {
    const t = (age - ray.delay) / ray.life;
    if (t <= 0 || t >= 1) continue;
    // The tip shoots ahead and the end catches up with it.
    const tip = ray.inner + (ray.far - ray.inner) * easeOut(t * 1.25, 4);
    const end = ray.inner + (ray.far - ray.inner) * easeOut((t - 0.16) / 0.84, 3);
    const cos = Math.cos(ray.angle);
    const sin = Math.sin(ray.angle);
    ctx.globalAlpha = Math.min(1, (1 - t) * 4);
    ctx.strokeStyle = ray.color;
    ctx.lineWidth = Math.max(0.3, ray.size * (1 - t * 0.55));
    ctx.beginPath();
    ctx.moveTo(cos * end, sin * end);
    ctx.lineTo(cos * tip, sin * tip);
    ctx.stroke();
  }
}

function drawConfetti(ctx: CanvasRenderingContext2D, { confetti, age }: Burst) {
  for (const piece of confetti) {
    const time = age - piece.delay;
    const t = time / piece.life;
    if (t <= 0 || t >= 1) continue;
    const out = piece.far * (1 - Math.exp(-piece.drag * time));
    const x =
      Math.cos(piece.angle) * out + Math.sin(piece.sway + time * 0.09) * piece.size * 0.9 * t;
    const y = Math.sin(piece.angle) * out + piece.fall * time * time;
    const size = piece.size * Math.min(1, time / 5) * (t > 0.72 ? (1 - t) / 0.28 : 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(piece.sway + piece.spin * time);
    const facing = Math.cos(piece.sway + piece.flip * time);
    if (piece.kind !== "disc" && piece.kind !== "hoop")
      ctx.scale(1, 0.25 + 0.75 * Math.abs(facing));
    ctx.globalAlpha = 1;
    ctx.fillStyle = piece.color;
    ctx.strokeStyle = piece.color;
    ctx.beginPath();
    if (piece.kind === "rect") {
      ctx.roundRect(-size, -size * 0.55, size * 2, size * 1.1, size * 0.18);
      ctx.fill();
    } else if (piece.kind === "disc") {
      ctx.arc(0, 0, size * 0.62, 0, TAU);
      ctx.fill();
    } else if (piece.kind === "triangle") {
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * 0.6, size * 0.85);
      ctx.lineTo(-size * 0.6, -size * 0.85);
      ctx.fill();
    } else if (piece.kind === "hoop") {
      ctx.lineWidth = size * 0.36;
      ctx.arc(0, 0, size * 0.66, 0, TAU);
      ctx.stroke();
    } else {
      ctx.lineWidth = size * 0.4;
      ctx.moveTo(-size * 1.5, 0);
      ctx.bezierCurveTo(-size * 0.7, -size * 1.9, 0, size * 1.9, size * 0.5, 0);
      ctx.quadraticCurveTo(size * 0.9, -size * 1.2, size * 1.5, 0);
      ctx.stroke();
    }
    // The side turned away from the light is darker.
    if (facing < 0 && piece.kind !== "hoop" && piece.kind !== "curl") {
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = "#000";
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawStreaks(ctx: CanvasRenderingContext2D, { streaks, age }: Burst) {
  ctx.lineCap = "round";
  for (const streak of streaks) {
    const time = age - streak.delay;
    const t = time / streak.life;
    if (t <= 0 || t >= 1) continue;
    const cos = Math.cos(streak.angle);
    const sin = Math.sin(streak.angle);
    const at = (moment: number) => {
      const past = Math.max(0, moment);
      const out = streak.far * (1 - Math.exp(-streak.drag * past));
      return [streak.x + cos * out, streak.y + sin * out + streak.fall * past * past] as const;
    };
    const [x, y] = at(time);
    const [midX, midY] = at(time - 5);
    const [endX, endY] = at(time - 13);
    const left = 1 - t;
    ctx.strokeStyle = streak.color;
    ctx.globalAlpha = Math.min(1, left * 1.6) * 0.35;
    ctx.lineWidth = streak.size * 0.8;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.quadraticCurveTo(midX, midY, x, y);
    ctx.stroke();
    ctx.globalAlpha = Math.min(1, left * 1.6);
    ctx.lineWidth = streak.size;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(x, y);
    ctx.stroke();
    // Crackles out.
    const crackle = t > 0.6 ? 0.55 + 0.45 * Math.sin(time * 1.1 + streak.angle * 9) : 1;
    ctx.globalAlpha = Math.min(1, left * 2.6);
    ctx.fillStyle = streak.color;
    ctx.beginPath();
    ctx.arc(x, y, streak.size * 1.35 * crackle, 0, TAU);
    ctx.fill();
  }
}

export function drawBurst(ctx: CanvasRenderingContext2D, burst: Burst): void {
  ctx.save();
  ctx.translate(burst.x, burst.y);
  drawRings(ctx, burst);
  drawStreaks(ctx, burst);
  drawRays(ctx, burst);
  drawConfetti(ctx, burst);
  ctx.restore();
  ctx.globalAlpha = 1;
}
