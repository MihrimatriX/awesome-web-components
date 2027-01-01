import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, type Point, rand, TAU } from "../core/utils";

/** Written by the button's event handlers, read by the scene every step. */
export interface AuraInput {
  /** Under the pointer, or just tapped. */
  hovered: boolean;
  /** Focused with the keyboard. */
  focused: boolean;
  /** A press sends a ring of light out. */
  burst: boolean;
  /** Set by the scene: redraws a canvas that is standing still. */
  refresh?: () => void;
}

export interface AuraOptions {
  input: AuraInput;
  button: () => HTMLElement | null;
  label: string;
  colors: readonly string[];
  /** Sparks shed by the flares. */
  sparks: number;
  /** Glow and orbit even when nobody uses the button. */
  idle: boolean;
  /** The aura has burnt out and nothing feeds it. */
  onFaded: () => void;
}

/** A comet of light on its own slightly different orbit. */
interface Flare {
  angle: number;
  /** Its place among the others, which keeps light on every side of the button. */
  place: number;
  /** How quickly it drifts ahead of that place and back again. */
  sway: number;
  tail: number;
  width: number;
  tilt: number;
  color: number;
  /** Size of the orbit compared with the others. */
  reach: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: number;
  front: boolean;
  phase: number;
}

interface TailPoint extends Point {
  /** 0 at the head, 1 at the end of the tail. */
  t: number;
  /** Across the direction of travel. */
  nx: number;
  ny: number;
  near: number;
}

interface Glow {
  soft: HTMLCanvasElement;
  core: HTMLCanvasElement;
}

const SPRITE_SIZE = 96;
const TAIL_STEPS = 54;
const STILL_STEPS = 150;
const BURST_STEPS = 54;
/** Shares of the tail drawn on top of each other: the overlap is what fades it out. */
const TAIL_LAYERS = [1, 0.78, 0.58, 0.4, 0.25, 0.13] as const;
const FLARES: readonly Omit<Flare, "angle">[] = [
  { place: 0, sway: 0.0061, tail: 2.5, width: 1, tilt: -0.1, color: 0, reach: 1 },
  { place: 2.25, sway: 0.0083, tail: 2.1, width: 0.74, tilt: 0.05, color: 1, reach: 1.08 },
  { place: 4.3, sway: 0.0072, tail: 2, width: 0.56, tilt: -0.18, color: 2, reach: 0.95 },
  { place: 1.05, sway: 0.0049, tail: 1.5, width: 0.3, tilt: 0.14, color: 0, reach: 1.17 },
];

function createGlow(color: string, stops: readonly (readonly [number, number, number])[]) {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  // Resolves any CSS colour, so an invalid one cannot throw inside the gradient.
  ctx.fillStyle = "#ffffff";
  ctx.fillStyle = color;
  const base = ctx.fillStyle;
  const middle = SPRITE_SIZE / 2;
  const light = ctx.createRadialGradient(middle, middle, 0, middle, middle, middle);
  for (const [at, white, alpha] of stops) {
    light.addColorStop(
      at,
      `color-mix(in srgb, color-mix(in srgb, white ${white}%, ${base}) ${alpha}%, transparent)`,
    );
  }
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return canvas;
}

const createGlows = (color: string): Glow => ({
  soft: createGlow(color, [
    [0, 8, 60],
    [0.3, 0, 30],
    [0.6, 0, 9],
    [0.99, 0, 0.4],
  ]),
  core: createGlow(color, [
    [0, 92, 100],
    [0.16, 70, 95],
    [0.38, 10, 55],
    [0.7, 0, 13],
    [0.99, 0, 0.4],
  ]),
});

export const setupAura: CanvasSetup<AuraOptions> = ({
  ctx,
  width,
  height,
  dpr,
  density,
  options,
  loop,
}) => {
  const body = { x: width / 2, y: height / 2, w: width * 0.4, h: 60, corner: 30 };
  const orbit = { rx: 100, ry: 30 };
  let measured: string | null = null;
  let painted: readonly string[] | null = null;
  let glows: Glow[] = [];
  let palette: string[] = [];
  const flares = FLARES.map((flare): Flare => ({ ...flare, angle: flare.place }));
  const sparks: Spark[] = [];

  let tick = 0;
  let turn = 5.2;
  let heat = 0;
  let owed = 0;
  let burstAge = BURST_STEPS;

  const measure = () => {
    measured = options().label;
    const button = options().button();
    if (!button) return;
    body.w = button.offsetWidth;
    body.h = button.offsetHeight;
    body.x = button.offsetLeft + body.w / 2;
    body.y = button.offsetTop + body.h / 2;
    body.corner = Number.parseFloat(getComputedStyle(button).borderTopLeftRadius) || body.h / 2;
    orbit.rx = Math.min(body.w * 0.5 + body.h * 0.95, width * 0.385);
    orbit.ry = Math.min(body.h * 0.74, height * 0.3);
  };

  const place = (flare: Flare, angle: number, grow: number) => {
    // The orbits sway, so the flares never run on one rigid track.
    const tilt = flare.tilt + Math.sin(tick * 0.006 + flare.reach * 9) * 0.05;
    const x = Math.cos(angle) * orbit.rx * flare.reach * grow;
    const y = Math.sin(angle) * orbit.ry * flare.reach * grow;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    return {
      x: body.x + x * cos - y * sin,
      y: body.y + x * sin + y * cos,
      /** -1 behind the button, 1 in front of it. */
      depth: Math.sin(angle),
    };
  };

  const shed = (flare: Flare, force: number) => {
    const at = place(flare, flare.angle - rand(0, 0.25), 1);
    const ahead = place(flare, flare.angle + 0.05, 1);
    const dx = ahead.x - at.x;
    const dy = ahead.y - at.y;
    const length = Math.hypot(dx, dy) || 1;
    const speed = body.h * rand(0.002, 0.013) * force;
    sparks.push({
      x: at.x + rand(-0.04, 0.04) * body.h,
      y: at.y + rand(-0.04, 0.04) * body.h,
      vx: (dx / length) * speed + rand(-1, 1) * body.h * 0.004 * force,
      vy: (dy / length) * speed + rand(-1, 0.7) * body.h * 0.005 * force,
      age: 0,
      life: rand(40, 125),
      size: body.h * (0.022 + rand(0, 1) ** 3 * 0.05),
      color: flare.color,
      front: at.depth > 0,
      phase: rand(0, TAU),
    });
  };

  const step = () => {
    const { input, label, sparks: amount, idle, onFaded } = options();
    if (measured !== label) measure();
    tick += 1;

    const active = input.hovered || input.focused;
    const target = active ? 1 : idle ? 0.55 + Math.sin(tick * 0.02) * 0.07 : 0;
    heat += (target - heat) * (target > heat ? 0.06 : 0.032);

    if (input.burst) {
      input.burst = false;
      burstAge = 0;
      for (let i = 0; i < amount * 0.55; i += 1) {
        const flare = flares[i % flares.length]!;
        const angle = flare.angle;
        flare.angle = rand(0, TAU);
        shed(flare, rand(2, 6));
        flare.angle = angle;
      }
    }
    if (burstAge < BURST_STEPS) burstAge += 1;

    turn += 0.021 * (0.5 + heat * 1.15);
    for (const flare of flares) {
      const at = turn + flare.place + 0.32 * Math.sin(tick * flare.sway + flare.reach * 20);
      // Quicker through the front half, as if it swung past the viewer.
      flare.angle = at - 0.22 * Math.cos(at);
    }

    owed += (amount / 80) * heat ** 1.5 * (0.5 + density * 0.5);
    for (; owed >= 1; owed -= 1) {
      // The bigger flares throw off more.
      const pick = rand(0, 1);
      shed(flares[pick < 0.5 ? 0 : pick < 0.8 ? 1 : pick < 0.94 ? 2 : 3]!, 1);
    }

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const spark = sparks[i]!;
      spark.age += 1;
      if (spark.age >= spark.life) {
        sparks.splice(i, 1);
        continue;
      }
      spark.vx = spark.vx * 0.975 + Math.sin(spark.phase + spark.age * 0.07) * body.h * 0.00022;
      spark.vy = spark.vy * 0.975 - body.h * 0.00022;
      spark.x += spark.vx;
      spark.y += spark.vy;
    }

    if (target === 0 && heat < 0.008 && sparks.length === 0 && burstAge === BURST_STEPS) {
      heat = 0;
      onFaded();
    }
  };

  const stamp = (sprite: HTMLCanvasElement, x: number, y: number, radius: number) => {
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  };

  /** A band along the first `share` of the tail that narrows from `size` to nothing. */
  const fillRibbon = (points: readonly TailPoint[], share: number, size: number) => {
    const upper: number[] = [];
    const lower: number[] = [];
    for (const point of points) {
      if (point.t > share) break;
      // Rounded at the head, drawn out at the end.
      const nose = Math.min(1, point.t * TAIL_STEPS * 0.45) ** 0.5;
      const half = size * point.near * nose * (1 - point.t / share) ** 0.8;
      upper.push(point.x + point.nx * half, point.y + point.ny * half);
      lower.push(point.x - point.nx * half, point.y - point.ny * half);
    }
    if (upper.length < 4) return;
    ctx.beginPath();
    ctx.moveTo(upper[0]!, upper[1]!);
    for (let i = 2; i < upper.length; i += 2) ctx.lineTo(upper[i]!, upper[i + 1]!);
    for (let i = lower.length - 2; i >= 0; i -= 2) ctx.lineTo(lower[i]!, lower[i + 1]!);
    ctx.fill();
  };

  const drawFlares = (front: boolean) => {
    const power = Math.min(1, heat * 1.6);
    for (const flare of flares) {
      const color = flare.color % glows.length;
      const glow = glows[color]!;
      const size = body.h * 0.05 * flare.width * (0.7 + heat * 0.5);
      const length = flare.tail * (0.65 + heat * 0.45);

      // The half of the orbit on this side of the button, as one or two runs of points.
      const runs: TailPoint[][] = [];
      let run: TailPoint[] | null = null;
      let last: TailPoint | null = null;
      let before = place(flare, flare.angle + length / TAIL_STEPS, 1);
      for (let i = 0; i <= TAIL_STEPS; i += 1) {
        const t = i / TAIL_STEPS;
        const point = place(flare, flare.angle - t * length, 1);
        const dx = point.x - before.x;
        const dy = point.y - before.y;
        const step = Math.hypot(dx, dy) || 1;
        before = point;
        // Nearer means bigger and brighter.
        const near = 0.74 + 0.32 * point.depth;
        const next = { ...point, t, nx: -dy / step, ny: dx / step, near };
        if (point.depth > 0 === front) {
          if (!run) {
            // Shares its first point with the other side, or the tail would show a gap.
            run = last ? [last] : [];
            runs.push(run);
          }
          run.push(next);
        } else {
          run?.push(next);
          run = null;
        }
        last = next;
      }

      for (const points of runs) {
        ctx.fillStyle = palette[color]!;
        for (const share of TAIL_LAYERS) {
          ctx.globalAlpha = power * 0.24;
          fillRibbon(points, share, size);
        }
        ctx.fillStyle = "#fff";
        for (const share of [0.3, 0.16]) {
          ctx.globalAlpha = power * 0.42;
          fillRibbon(points, share, size * 0.55);
        }
        points.forEach((point, index) => {
          if (index % 3 !== 0) return;
          ctx.globalAlpha = Math.min(1, power * (1 - point.t) ** 1.7 * point.near * 0.5);
          stamp(glow.soft, point.x, point.y, body.h * 0.46 * flare.width ** 0.5 * point.near);
        });
        const head = points[0]!;
        if (head.t === 0) {
          ctx.globalAlpha = power * head.near;
          stamp(glow.core, head.x, head.y, size * 3.6 * head.near);
          ctx.globalAlpha = power * 0.7 * head.near;
          stamp(glow.soft, head.x, head.y, body.h * 0.75 * flare.width ** 0.5 * head.near);
        }
      }
    }
  };

  /** The faint track the flares run on. */
  const drawTrack = (front: boolean) => {
    const from = front ? 0 : Math.PI;
    for (const flare of flares.slice(0, 3)) {
      const color = flare.color % glows.length;
      ctx.strokeStyle = palette[color]!;
      ctx.lineWidth = Math.max(0.6, body.h * 0.009);
      ctx.globalAlpha = Math.min(1, heat) * (front ? 0.34 : 0.2);
      ctx.beginPath();
      for (let i = 0; i <= 48; i += 1) {
        const point = place(flare, from + (i / 48) * Math.PI, 1);
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      }
      ctx.stroke();
    }
  };

  const drawSparks = (front: boolean) => {
    for (const spark of sparks) {
      if (spark.front !== front) continue;
      const t = spark.age / spark.life;
      const twinkle = 0.72 + 0.28 * Math.sin(spark.phase + spark.age * 0.35);
      ctx.globalAlpha = Math.min(1, t * 9) * (1 - t) ** 1.2 * twinkle;
      stamp(glows[spark.color % glows.length]!.core, spark.x, spark.y, spark.size * (2.3 - t));
    }
  };

  const drawBurst = (front: boolean) => {
    if (burstAge >= BURST_STEPS) return;
    const t = burstAge / BURST_STEPS;
    const grow = 1 + (1 - (1 - t) ** 3) * 0.75;
    ctx.strokeStyle = palette[0]!;
    for (const [share, lineWidth] of [
      [0.05, 0.34],
      [0.05, 0.2],
      [0.09, 0.1],
      [0.85, 0.03],
    ] as const) {
      ctx.globalAlpha = (1 - t) ** 1.6 * share;
      ctx.lineWidth = Math.max(1, body.h * lineWidth * (1 - t * 0.6));
      ctx.beginPath();
      ctx.ellipse(
        body.x,
        body.y,
        orbit.rx * grow,
        orbit.ry * grow,
        flares[0]!.tilt,
        front ? 0 : Math.PI,
        front ? Math.PI : TAU,
      );
      ctx.stroke();
    }
  };

  const pill = (path: Path2D) =>
    path.roundRect(body.x - body.w / 2, body.y - body.h / 2, body.w, body.h, body.corner);

  const render = () => {
    const { colors } = options();
    if (painted !== colors) {
      painted = colors;
      glows = colors.map(createGlows);
      palette = colors.map((color) => {
        ctx.fillStyle = "#ffffff";
        ctx.fillStyle = color;
        return String(ctx.fillStyle);
      });
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    if (heat < 0.008 && sparks.length === 0 && burstAge === BURST_STEPS) return;
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "butt";

    // One canvas lies over the button; leaving the pill out is what puts light behind it.
    const around = new Path2D();
    around.rect(0, 0, width, height);
    pill(around);
    ctx.save();
    ctx.clip(around, "evenodd");
    drawBurst(false);
    drawTrack(false);
    drawFlares(false);
    drawSparks(false);
    ctx.restore();

    // The button's face catches light from the flares that pass in front.
    const face = new Path2D();
    pill(face);
    ctx.save();
    ctx.clip(face);
    for (const flare of flares) {
      const at = place(flare, flare.angle, 1);
      const near = clamp(at.depth * 1.6 + 0.5, 0, 1);
      ctx.globalAlpha = Math.min(1, near * heat * flare.width * 0.8);
      stamp(glows[flare.color % glows.length]!.soft, at.x, at.y, body.h * 1.5);
    }
    ctx.restore();

    drawBurst(true);
    drawTrack(true);
    drawFlares(true);
    drawSparks(true);
  };

  const { input, idle } = options();
  input.refresh = () => {
    if (measured !== options().label) measure();
    render();
  };
  const lit = idle || input.hovered || input.focused;
  const stop = loop(step, { render, warmup: lit ? STILL_STEPS : 1 });
  return () => {
    stop();
    input.refresh = undefined;
  };
};
