import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, mapRange, seededRandom } from "../core/utils";

export interface StripeFillInput {
  hovered: boolean;
  focused: boolean;
  /** Where the fill starts, 0 (left edge) to 1 (right edge). */
  x: number;
  /** Set to true by a press; the scene takes it back. */
  kick: boolean;
  /** Redraws a canvas whose loop is standing still, with the lines moved to where they belong. */
  refresh?: (settled: boolean) => void;
}

export interface StripeFillOptions {
  input: StripeFillInput;
  button: () => HTMLElement | null;
  color: string;
  accent: string;
  background: string;
  lines: number;
  backdrop: boolean;
  demo: boolean;
  stopped: boolean;
}

interface Line {
  /** Centre, 0 to 1 across the button. */
  at: number;
  width: number;
  light: number;
  shade: number;
  half: number;
  shift: number;
  phase: number;
  pace: number;
  /** How far it shoots out of the button, and how that splits between up and down. */
  reach: number;
  up: number;
  rate: number;
  jitter: number;
  /** 0: a loose line, 1: part of the solid face. */
  merged: number;
  kick: number;
}

const SHADES = 5;
/** Steps in one round of the demo: 5.6 seconds. */
const DEMO_STEPS = 336;
const DEMO_STARTS = [0.5, 0.16, 0.84];
/** The first round starts part of the way in, so the label is covered within two seconds. */
const DEMO_HEAD_START = 34;
/** The demo as a still picture: the middle solid, both ends still loose lines. */
const STILL_SPREAD = 0.31;

const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

function strip(paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) paint(ctx);
  return canvas;
}

function fade(ctx: CanvasRenderingContext2D, stops: readonly [number, number][]): CanvasGradient {
  const gradient = ctx.createLinearGradient(0, 0, 0, 128);
  for (const [at, alpha] of stops) gradient.addColorStop(at, `rgba(255,255,255,${alpha})`);
  return gradient;
}

/** Every shade from `color` to `accent`, once with soft ends and once solid. */
function buildStrips(color: string, accent: string) {
  const solid = Array.from({ length: SHADES }, (_, shade) =>
    strip((ctx) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 2, 128);
      ctx.globalAlpha = shade / (SHADES - 1);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 2, 128);
    }),
  );
  const soft = solid.map((source) =>
    strip((ctx) => {
      ctx.drawImage(source, 0, 0);
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = fade(ctx, [
        [0, 0],
        [0.22, 0.75],
        [0.5, 1],
        [0.78, 0.75],
        [1, 0],
      ]);
      ctx.fillRect(0, 0, 2, 128);
    }),
  );
  const shine = strip((ctx) => {
    ctx.fillStyle = fade(ctx, [
      [0, 0.35],
      [0.12, 0.3],
      [0.5, 1],
      [1, 0],
    ]);
    ctx.fillRect(0, 0, 2, 128);
  });
  const glow = document.createElement("canvas");
  glow.width = 64;
  glow.height = 64;
  const light = glow.getContext("2d");
  if (light) {
    light.drawImage(solid[1]!, 0, 0, 64, 64);
    light.globalCompositeOperation = "destination-in";
    const round = light.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (let stop = 0; stop <= 8; stop += 1) {
      const rest = 1 - (stop / 8) ** 2;
      round.addColorStop(stop / 8, `rgba(255,255,255,${(rest * rest * rest).toFixed(3)})`);
    }
    light.fillStyle = round;
    light.fillRect(0, 0, 64, 64);
  }
  return { solid, soft, shine, glow };
}

/** Loose lines that shoot out and close up into a solid face, starting from the pointer. */
export const setupStripes: CanvasSetup<StripeFillOptions> = ({
  ctx,
  width,
  height,
  scale,
  density,
  options,
  loop,
}) => {
  const button = options().button();
  if (!button) return undefined;
  const { input } = options();
  const left = button.offsetLeft;
  const top = button.offsetTop;
  const w = button.offsetWidth;
  const h = button.offsetHeight;
  const middle = top + h / 2;
  const radius = Math.min(h / 2, Number.parseFloat(getComputedStyle(button).borderRadius) || 0);

  const random = seededRandom(41);
  // Lines closer than this would merge into grey instead of reading as lines.
  const count = Math.round(Math.min(options().lines, w / 2.6));
  const slot = w / count;
  const lines: Line[] = Array.from({ length: count }, (_, index) => ({
    at: (index + 0.5) / count,
    width: slot * (0.16 + random() ** 2 * 0.62),
    light: 0.34 + random() ** 1.3 * 0.66,
    shade: Math.floor(random() ** 1.6 * SHADES),
    half: h * (0.2 + random() * 0.44),
    shift: h * (random() - 0.5) * 0.52,
    phase: random() * 6.28,
    pace: 0.012 + random() * 0.035,
    reach: h * (0.25 + random() ** 2.2 * 2.3),
    up: random() < 0.5 ? 0.85 + random() * 0.15 : random() * 0.3,
    rate: 0.026 + random() * 0.022,
    jitter: (random() - 0.5) * 0.1,
    merged: 0,
    kick: 0,
  }));

  const curtain = Array.from(
    { length: Math.round((width / (9 * scale + 2)) * (0.6 + density * 0.4)) },
    () => ({
      x: random() * width,
      width: 0.6 + random() ** 3 * 3 * scale,
      light: 0.05 + random() ** 3 * 0.34,
      shade: Math.floor(random() * SHADES),
      length: height * (0.5 + random() * 1.1),
      y: height * random(),
      phase: random() * 6.28,
      pace: 0.006 + random() * 0.02,
    }),
  );

  let strips = buildStrips(options().color, options().accent);
  let colors = `${options().color}|${options().accent}`;
  let tick = 0;
  let round = 0;
  let demoStep = DEMO_HEAD_START;
  let spread = -0.1;
  let origin = 0.5;

  const held = () => input.hovered || input.focused;

  /** How far from `origin` the lines are told to close up. */
  const moveFront = () => {
    if (held()) {
      // A fill that is already under way keeps its starting point.
      if (spread <= 0) origin = input.x;
      spread = Math.min(1.1, Math.max(0, spread) + 0.034);
      return;
    }
    if (!options().demo) {
      spread = Math.max(-0.1, Math.min(spread, Math.max(origin, 1 - origin) + 0.07) - 0.03);
      return;
    }
    if (demoStep === 0) origin = DEMO_STARTS[round % DEMO_STARTS.length]!;
    demoStep += 1;
    if (demoStep < 130) spread = mapRange(demoStep, 0, 130, -0.02, origin === 0.5 ? 0.6 : 0.95);
    else if (demoStep > 262) spread -= 0.022;
    if (demoStep >= DEMO_STEPS) {
      demoStep = 0;
      round += 1;
      spread = -0.1;
    }
  };

  const wantsMerge = (line: Line) => Math.abs(line.at - origin) < spread + line.jitter;

  const step = () => {
    if (options().stopped) return;
    tick += 1;
    moveFront();
    if (input.kick) {
      input.kick = false;
      for (const line of lines) line.kick = 1;
    }
    // The demo takes its time, so that more lines are in flight at once.
    const pace = held() || !options().demo ? 1 : 0.5;
    for (const line of lines) {
      const change = wantsMerge(line) ? line.rate : -line.rate * 0.8;
      line.merged = clamp(line.merged + change * pace, 0, 1);
      line.kick *= 0.9;
    }
  };

  /** Without a running loop there is no transition: the lines go straight to where they belong. */
  const settle = () => {
    origin = held() ? input.x : 0.5;
    spread = held() ? 1.1 : options().demo ? STILL_SPREAD : -0.1;
    for (const line of lines) {
      const edge = spread + line.jitter - Math.abs(line.at - origin);
      line.merged = held() ? 1 : clamp(edge * 9 + 0.5, 0, 1);
      line.kick = 0;
    }
  };

  let clip = "";
  /** The dark copy of the label shows exactly where the face is solid. */
  const clipLabel = () => {
    const closed = (index: number) => (lines[index]?.merged ?? 0) > 0.66;
    // One late line in between does not split a word.
    const solid = (index: number) => closed(index) || (closed(index - 1) && closed(index + 1));
    const start = clamp(Math.floor(origin * count), 0, count - 1);
    let from = start;
    let to = start;
    if (solid(start)) {
      while (solid(from - 1)) from -= 1;
      while (to < count && solid(to)) to += 1;
    }
    const next = `inset(0 ${((1 - to / count) * 100).toFixed(1)}% 0 ${((from / count) * 100).toFixed(1)}%)`;
    if (next === clip) return;
    clip = next;
    button.style.setProperty("--mxac-stripe-fill-button-clip", next);
  };

  const render = () => {
    const { color, accent, background, backdrop } = options();
    if (colors !== `${color}|${accent}`) {
      colors = `${color}|${accent}`;
      strips = buildStrips(color, accent);
    }
    let merged = 0;
    for (const line of lines) merged += line.merged;
    const power = merged / count;

    ctx.clearRect(0, 0, width, height);
    if (backdrop) {
      for (const line of curtain) {
        const near = 1 - smooth(0, w * 0.85, Math.abs(line.x - left - w / 2));
        const pulse = 0.62 + 0.38 * Math.sin(line.phase + tick * line.pace);
        ctx.globalAlpha = Math.min(1, line.light * pulse * (1 + near * power * 1.5));
        const y = line.y + Math.sin(line.phase * 3 + tick * line.pace * 0.5) * height * 0.16;
        ctx.drawImage(
          strips.soft[line.shade]!,
          line.x,
          y - line.length / 2,
          line.width,
          line.length,
        );
      }
    }

    // The well the lines stand in.
    const face = new Path2D();
    face.roundRect(left, top, w, h, radius);
    ctx.globalAlpha = 0.84;
    ctx.fillStyle = background;
    ctx.fill(face);

    // Light thrown on the wall by the solid part.
    ctx.globalCompositeOperation = "lighter";
    for (let index = 1; index < count; index += 3) {
      const line = lines[index]!;
      const solid = smooth(0.45, 1, line.merged);
      if (solid === 0) continue;
      const wide = h * 2.1;
      const tall = h * (2.9 + line.kick * 0.7);
      ctx.globalAlpha = Math.min(1, (0.42 * solid * slot * 3) / h);
      const x = left + line.at * w - wide / 2;
      ctx.drawImage(strips.glow, x, middle - tall / 2, wide, tall);
    }
    ctx.globalCompositeOperation = "source-over";

    for (const line of lines) {
      const eased = smooth(0, 1, line.merged);
      const burst = (Math.sin(Math.PI * line.merged) + line.kick * 0.55) * line.reach;
      const sway = Math.sin(line.phase + tick * line.pace);
      const half = line.half * (1 + 0.45 * sway) * (1 - eased) + (h / 2) * eased;
      const shift = line.shift * (1 - eased) * (1 + 0.3 * sway);
      const upper = middle + shift - half - burst * line.up;
      const lower = middle + shift + half + burst * (1 - line.up);
      const thick = line.width + (slot * 0.9 - line.width) * eased * 0.6;
      // Dimmer behind the words, so that the label stays readable.
      const quiet = 1 - 0.58 * (1 - smooth(0.2, 0.42, Math.abs(line.at - 0.5))) * (1 - eased);
      ctx.globalAlpha = clamp((line.light + (1 - line.light) * eased) * quiet, 0, 1);
      ctx.drawImage(
        strips.soft[line.shade]!,
        left + line.at * w - thick / 2,
        upper,
        thick,
        lower - upper,
      );
    }

    if (power > 0) {
      ctx.save();
      ctx.clip(face);
      for (const line of lines) {
        const solid = smooth(0.5, 0.95, line.merged);
        if (solid === 0) continue;
        const wide = slot * (0.35 + 0.65 * solid) + (solid === 1 ? 0.7 : 0);
        const x = left + line.at * w - wide / 2;
        ctx.globalAlpha = solid;
        ctx.drawImage(strips.solid[0]!, x, top, wide, h);
        ctx.globalAlpha = solid * line.at * 0.5;
        ctx.drawImage(strips.solid[SHADES - 1]!, x, top, wide, h);
        // The face keeps a trace of its lines: a slow shimmer runs through it.
        const shimmer = 0.5 + 0.5 * Math.sin(line.at * 11 - tick * 0.045 + line.phase * 0.16);
        ctx.globalAlpha = solid * Math.min(1, 0.16 + 0.34 * shimmer + line.kick * 0.5);
        ctx.drawImage(strips.shine, x, top, wide, h);
      }
      ctx.restore();
    }

    ctx.globalAlpha = 0.32 + 0.5 * power;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke(face);
    ctx.globalAlpha = 1;
    clipLabel();
  };

  if (options().stopped) settle();
  input.refresh = (settled) => {
    if (settled) settle();
    render();
  };
  const stop = loop(step, { render });

  return () => {
    stop();
    input.refresh = undefined;
  };
};
