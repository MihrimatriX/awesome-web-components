"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, seededRandom, TAU, toInt, toNumber } from "../core/utils";

export interface MagicDotsProps extends Omit<CanvasEffectProps, "color">, InteractiveProps {
  /** Colours of the dots, mixed evenly. @default ["#b8ff4a", "#2fe3ff", "#ff4f9a", "#ffc24a", "#a07bff"] */
  colors?: string[];
  /** Number of dots, scaled by the quality budget. @default 460 */
  dots?: number;
  /** Size of the sphere; 1 fills about 60% of the box's short side. @default 1 */
  size?: number;
  /** Size of a single dot. @default 1 */
  dotSize?: number;
  /** How far the cloud is pulled apart by a fast pointer. 0 keeps the sphere stiff. @default 1 */
  stretch?: number;
  /** Background colour. @default "#170d33" */
  background?: string;
}

interface DotOptions {
  colors: string[];
  dots: number;
  size: number;
  dotSize: number;
  stretch: number;
  background: string;
  interactive: boolean;
  /** Paused or reduced motion: input is ignored, so the still picture stays whole. */
  still: boolean;
  /** Filled in by the scene, so a still component can show changed props. */
  repaint: RefObject<(() => void) | null>;
}

interface Dot {
  /** Home on the unit sphere, or on the ring around it. */
  hx: number;
  hy: number;
  hz: number;
  /** Place relative to the dot's own centre, in sphere radii. */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** The centre this dot follows; each lags behind the pointer by its own amount. */
  cx: number;
  cy: number;
  lag: number;
  /** Where it was drawn last, for the streak. NaN before the first frame. */
  lastX: number;
  lastY: number;
  size: number;
  pick: number;
  twinkle: number;
  ring: boolean;
}

const DEFAULT_COLORS = ["#b8ff4a", "#2fe3ff", "#ff4f9a", "#ffc24a", "#a07bff"];
const DEFAULT_BACKGROUND = "#170d33";
const SPRITE = 64;
/** Distance of the eye from the middle of the sphere, in radii. */
const EYE = 3.1;
const IDLE_BEAT = 270;
const GATHER_STEPS = 34;

const readable = (color: string, fallback: string) =>
  CSS.supports("color", color) ? color : fallback;

/** A hot white core in a halo of the dot's colour. */
function createGlow(color: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE;
  canvas.height = SPRITE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const half = SPRITE / 2;
  const halo = ctx.createRadialGradient(half, half, 0, half, half, half);
  for (const [at, alpha] of [
    [0, 1],
    [0.13, 1],
    [0.2, 0.62],
    [0.32, 0.27],
    [0.55, 0.09],
    [1, 0],
  ] as const) {
    halo.addColorStop(at, `rgba(0,0,0,${alpha})`);
  }
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  ctx.globalCompositeOperation = "source-atop";
  const core = ctx.createRadialGradient(half, half, 0, half, half, half * 0.19);
  core.addColorStop(0, "rgba(255,255,255,.95)");
  core.addColorStop(0.45, "rgba(255,255,255,.6)");
  core.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  return canvas;
}

/** Soft light without a core, for the middle of the cloud. */
function createHaze(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE * 2;
  canvas.height = SPRITE * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const haze = ctx.createRadialGradient(SPRITE, SPRITE, 0, SPRITE, SPRITE, SPRITE);
  for (let i = 0; i <= 8; i += 1) {
    haze.addColorStop(i / 8, `rgba(226,214,255,${(1 - i / 8) ** 2.4})`);
  }
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, SPRITE * 2, SPRITE * 2);
  return canvas;
}

const setupDots: CanvasSetup<DotOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density,
  options,
  pointer,
  still,
}) => {
  const random = seededRandom(95);
  const short = Math.min(w, h);
  /** Dots shrink with the sphere, a little slower than it does. */
  const unit = clamp(0.2 + short / 560, 0.4, 1.7);
  const dots: Dot[] = [];
  /** Orientation of the sphere, row by row. */
  const turn = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const centre = { x: w * 0.5, y: h * 0.5 };
  const goal = { x: centre.x, y: centre.y };
  let ringAngle = 0;
  let phase = -0.97;
  let following = false;
  let idleFor = 1000;
  let beat = 20;
  let holding = false;
  /** Steps the dots have been gathering; 0 while they are free. */
  let gathered = 0;
  let charge = 0;
  let wave = 1;
  const waveAt = { x: 0, y: 0 };

  const addDot = () => {
    const ring = random() < 0.24;
    const angle = random() * TAU;
    const dot: Dot = {
      hx: 0,
      hy: 0,
      hz: 0,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      cx: centre.x,
      cy: centre.y,
      lag: random(),
      lastX: Number.NaN,
      lastY: Number.NaN,
      size: ring ? 0.55 + random() * 0.5 : 0.6 + random() ** 2.4 * 1.9,
      pick: random(),
      twinkle: random() * TAU,
      ring,
    };
    if (ring) {
      const out = 1.34 + random() * 0.2;
      dot.hx = Math.cos(angle) * out;
      dot.hy = (random() - 0.5) * 0.05;
      dot.hz = Math.sin(angle) * out;
    } else {
      // Mostly the shell, so it reads as a hollow sphere, with some drifting inside.
      const out = random() < 0.82 ? 0.93 + random() * 0.12 : 0.35 + random() * 0.5;
      const up = random() * 2 - 1;
      const flat = Math.sqrt(1 - up * up);
      dot.hx = Math.cos(angle) * flat * out;
      dot.hy = up * out;
      dot.hz = Math.sin(angle) * flat * out;
    }
    dot.x = dot.hx;
    dot.y = dot.hy;
    dot.z = dot.hz;
    dots.push(dot);
  };

  /** Rolls the sphere by small angles around the screen's x, y and z axes. */
  const roll = (ax: number, ay: number, az: number) => {
    const m = turn;
    for (let column = 0; column < 3; column += 1) {
      const x = m[column]!;
      const y = m[column + 3]!;
      const z = m[column + 6]!;
      m[column] = x + ay * z - az * y;
      m[column + 3] = y + az * x - ax * z;
      m[column + 6] = z + ax * y - ay * x;
    }
    // Small-angle steps stretch the axes a little each time; pull them back to unit length.
    for (let row = 0; row < 9; row += 3) {
      if (row > 0) {
        const along = m[0]! * m[row]! + m[1]! * m[row + 1]! + m[2]! * m[row + 2]!;
        for (let i = 0; i < 3; i += 1) m[row + i] = m[row + i]! - along * m[i]!;
      }
      const length = Math.hypot(m[row]!, m[row + 1]!, m[row + 2]!) || 1;
      for (let i = 0; i < 3; i += 1) m[row + i] = m[row + i]! / length;
    }
  };

  const burst = () => {
    for (const dot of dots) {
      const length = Math.hypot(dot.x, dot.y, dot.z) || 1;
      const push = (0.11 + random() * 0.2) * (dot.ring ? 0.8 : 1);
      dot.vx = (dot.x / length + (random() - 0.5) * 0.5) * push;
      dot.vy = (dot.y / length + (random() - 0.5) * 0.5) * push;
      dot.vz = (dot.z / length + (random() - 0.5) * 0.5) * push;
    }
    wave = 0;
    Object.assign(waveAt, centre);
    gathered = 0;
  };

  const reacts = () => options().interactive && !options().still;
  const onMove = (event: PointerEvent) => {
    if (!reacts()) return;
    Object.assign(goal, pointer(event));
    following = true;
  };
  const onDown = (event: PointerEvent) => {
    if (!reacts()) return;
    onMove(event);
    holding = true;
    gathered = Math.max(1, gathered);
  };
  const onUp = () => {
    holding = false;
  };
  const onLeave = () => {
    holding = false;
    if (!following) return;
    following = false;
    idleFor = 0;
    beat = 60;
  };
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onDown, { signal });
  canvas.addEventListener("pointerup", onUp, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  const recount = () => {
    const count = Math.max(12, Math.round(options().dots * (0.45 + density * 0.55)));
    while (dots.length < count) addDot();
    if (dots.length > count) dots.length = count;
  };

  const step = () => {
    const { stretch, interactive } = options();
    recount();

    const fromX = centre.x;
    const fromY = centre.y;
    if (following && interactive) {
      centre.x += (goal.x - centre.x) * 0.32;
      centre.y += (goal.y - centre.y) * 0.32;
    } else {
      idleFor += 1;
      if (idleFor <= 40) {
        // A quick tap is over before the cloud has reached it.
        centre.x += (goal.x - centre.x) * 0.2;
        centre.y += (goal.y - centre.y) * 0.2;
      } else {
        beat += 1;
        // Rests, then darts to the next spot: that is where the stretching shows.
        phase += 0.008 + 0.05 * Math.max(0, Math.sin(phase * 2)) ** 3;
        const room = Math.max(0, w / 2 - short * 0.56);
        const roomY = Math.max(0, h / 2 - short * 0.5);
        const ease = Math.min(0.14, 0.01 + (idleFor - 40) * 0.0015);
        const toX = w / 2 + Math.cos(phase) * Math.min(room, short * 0.75);
        const toY = h / 2 + Math.sin(phase * 2) * (roomY * 0.6 + short * 0.035);
        centre.x += (toX - centre.x) * ease;
        centre.y += (toY - centre.y) * ease;
        if (beat >= IDLE_BEAT && gathered === 0) {
          beat = 0;
          gathered = 1;
        }
      }
    }

    if (gathered > 0) {
      gathered += 1;
      if (gathered > GATHER_STEPS && !holding) burst();
    }
    const pull = gathered > 0 ? 1 : 0;
    charge += (pull - charge) * (pull ? 0.1 : 0.16);
    wave = Math.min(1, wave + 0.026);

    const vx = centre.x - fromX;
    const vy = centre.y - fromY;
    const reach = short * 0.3;
    // Rolls along the way it moves, like a ball under the hand, on top of a slow spin.
    roll(
      -0.0028 - clamp(vy / reach, -0.3, 0.3) * 0.5,
      0.0095 + charge * 0.1 + clamp(vx / reach, -0.3, 0.3) * 0.5,
      0.0012,
    );

    ringAngle += 0.006 + charge * 0.09;
    const ringCos = Math.cos(ringAngle);
    const ringSin = Math.sin(ringAngle);
    const squeeze = gathered > 0 ? 0.25 : 1;
    const firm = gathered > 0 ? 0.045 : 0.017;
    const m = turn;
    for (const dot of dots) {
      let tx: number;
      let ty: number;
      let tz: number;
      if (dot.ring) {
        // The ring keeps its tilt, or the rolling would turn it edge-on and hide it.
        const along = dot.hx * ringCos - dot.hz * ringSin;
        const deep = dot.hx * ringSin + dot.hz * ringCos;
        const up = dot.hy + deep * 0.34;
        tx = (along * 0.95 + up * 0.31) * squeeze;
        ty = (up * 0.95 - along * 0.31) * squeeze;
        tz = deep * 0.94 * squeeze;
      } else {
        tx = (m[0]! * dot.hx + m[1]! * dot.hy + m[2]! * dot.hz) * squeeze;
        ty = (m[3]! * dot.hx + m[4]! * dot.hy + m[5]! * dot.hz) * squeeze;
        tz = (m[6]! * dot.hx + m[7]! * dot.hy + m[8]! * dot.hz) * squeeze;
      }
      const drag = gathered > 0 ? 0.8 : 0.905;
      dot.vx = (dot.vx + (tx - dot.x) * firm) * drag;
      dot.vy = (dot.vy + (ty - dot.y) * firm) * drag;
      dot.vz = (dot.vz + (tz - dot.z) * firm) * drag;
      dot.x += dot.vx;
      dot.y += dot.vy;
      dot.z += dot.vz;
      const follow = 1 / (1 + stretch * (1.2 + dot.lag ** 1.6 * 15));
      dot.cx += (centre.x - dot.cx) * follow;
      dot.cy += (centre.y - dot.cy) * follow;
      dot.twinkle += 0.05;
    }
  };

  let look = "";
  let palette: string[] = [];
  let glows: HTMLCanvasElement[] = [];
  let light: HTMLCanvasElement | null = null;

  const render = () => {
    const { colors, size, dotSize, background } = options();
    recount();
    const wanted = `${colors.join("|")}|${background}`;
    if (wanted !== look) {
      look = wanted;
      palette = colors.map((color, i) =>
        readable(color, DEFAULT_COLORS[i % DEFAULT_COLORS.length]!),
      );
      glows = palette.map(createGlow);
      light = createHaze();
      const second = palette[1 % palette.length]!;
      const third = palette[2 % palette.length]!;
      canvas.style.background = `radial-gradient(ellipse 65% 80% at 18% 8%, color-mix(in srgb, ${second} 20%, transparent), transparent 75%), radial-gradient(ellipse 70% 85% at 88% 100%, color-mix(in srgb, ${third} 26%, transparent), transparent 75%), ${readable(background, DEFAULT_BACKGROUND)}`;
    }
    // The ring around the sphere reaches out half as far again.
    const radius = Math.min(short * 0.3, w * 0.27, 300) * size;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    if (light) {
      const shine = radius * (1.1 + charge * 0.5);
      ctx.globalAlpha = 0.22 + charge * 0.5;
      ctx.drawImage(light, centre.x - shine, centre.y - shine, shine * 2, shine * 2);
    }
    if (wave < 1) {
      const out = 1 - (1 - wave) ** 3;
      ctx.globalAlpha = (1 - wave) ** 1.6 * 0.8;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(0.5, 7 * unit * (1 - out));
      ctx.beginPath();
      ctx.arc(waveAt.x, waveAt.y, radius * (0.2 + out * 1.9), 0, TAU);
      ctx.stroke();
    }

    ctx.lineCap = "round";
    for (const dot of dots) {
      const near = EYE / Math.max(0.6, EYE - dot.z);
      const x = dot.cx + dot.x * radius * near;
      const y = dot.cy + dot.y * radius * near;
      // 0 at the far side, 1 at the near side.
      const front = clamp((dot.z + 1.3) / 2.6, 0, 1);
      const color = Math.floor(dot.pick * palette.length) % palette.length;
      const glimmer = 0.82 + 0.18 * Math.sin(dot.twinkle * 2);
      const r = dot.size * dotSize * 2.5 * unit * near * (0.6 + front * 0.65) * (1 - charge * 0.3);
      const alpha = (0.24 + front * 0.76) * glimmer * (1 - charge * 0.55);
      const moved = Math.hypot(x - dot.lastX, y - dot.lastY);
      if (moved > r * 0.7) {
        // Longer than the real step: the eye reads it as speed.
        const tail = Math.min(4.2, (90 * unit) / moved);
        ctx.globalAlpha = alpha * 0.5;
        ctx.strokeStyle = palette[color]!;
        ctx.lineWidth = r * 0.95;
        ctx.beginPath();
        ctx.moveTo(x - (x - dot.lastX) * tail, y - (y - dot.lastY) * tail);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      dot.lastX = x;
      dot.lastY = y;
      ctx.globalAlpha = alpha;
      const halo = r * 4.2;
      ctx.drawImage(glows[color]!, x - halo, y - halo, halo * 2, halo * 2);
    }
    ctx.globalAlpha = 1;
  };

  roll(0, 0, 0.42);
  for (let i = 0; i < 12; i += 1) roll(0.04, 0, 0);
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: still ? 180 : 60 });

  return () => {
    stop();
    events.abort();
    if (repaint.current === render) repaint.current = null;
  };
};

/** A rolling sphere of glowing dots around the pointer: speed stretches it, a press gathers it into a burst. */
export function MagicDots({
  colors = DEFAULT_COLORS,
  dots = 460,
  size = 1,
  dotSize = 1,
  stretch = 1,
  background = DEFAULT_BACKGROUND,
  interactive = true,
  ...rest
}: MagicDotsProps) {
  const repaint = useRef<(() => void) | null>(null);
  const still = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const options: DotOptions = {
    colors: colors.length > 0 ? colors : DEFAULT_COLORS,
    dots: toInt(dots, 460, 12, 1500),
    size: toNumber(size, 1, 0.2, 3),
    dotSize: toNumber(dotSize, 1, 0.3, 4),
    stretch: toNumber(stretch, 1, 0, 4),
    background,
    interactive: Boolean(interactive),
    still,
    repaint,
  };
  const look = [options.dots, options.size, options.dotSize, background, ...options.colors].join(
    "|",
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: a paused canvas has no loop to pick these up
  useEffect(() => {
    repaint.current?.();
  }, [look]);

  return (
    <CanvasHost
      {...rest}
      setup={setupDots}
      options={options}
      followsPointer={options.interactive}
      defaultHeight={400}
      label="A sphere of glowing dots around the pointer"
    />
  );
}
