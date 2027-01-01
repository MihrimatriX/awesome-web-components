"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, TAU, toInt, toNumber } from "../core/utils";

export interface SwirlBackgroundProps extends CanvasEffectProps, InteractiveProps {
  /** Colours of the rays, used in turn (2–8). */
  colors?: readonly string[];
  /** Number of rays (4–48), rounded so that the colours repeat evenly. @default 24 */
  rays?: number;
  /** How far the rays curl, in turns between the centre and the edge; negative curls the other way. @default 0.65 */
  twist?: number;
  /** `1` sinks the centre into a deep funnel, `0` is flat, `-1` pushes it out as a dome. @default 0.7 */
  depth?: number;
  /** How far the disc leans towards the pointer, in degrees (0–35). @default 24 */
  tilt?: number;
}

type Rgb = readonly [number, number, number];

interface SwirlOptions {
  colors: readonly string[];
  rays: number;
  twist: number;
  depth: number;
  tilt: number;
  interactive: boolean;
  speed: number;
  /** Moving, held by `paused`, or a still picture because of reduced motion. */
  motion: "moving" | "paused" | "reduced";
  /** Lets a prop change redraw a scene that stands still. */
  repaint: RefObject<(() => void) | null>;
}

interface Palette {
  key: string;
  rays: ReadonlyArray<{ body: string; light: string; shade: string; edge: string }>;
  strongest: Rgb;
  deep: Rgb;
}

const DEFAULT_COLORS = ["#ff3d6e", "#fff3e2", "#ff9f1c", "#fff3e2"] as const;
/** Points along each curved edge. */
const SAMPLES = 46;
/** Most ray edges that may pass one spot per second; more would start to flicker. */
const MAX_PASSES = 2;
const WHITE: Rgb = [255, 255, 255];

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  Math.round(from[0] + (to[0] - from[0]) * amount),
  Math.round(from[1] + (to[1] - from[1]) * amount),
  Math.round(from[2] + (to[2] - from[2]) * amount),
];
const rgba = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r},${g},${b},${alpha})`;

/** Any CSS colours as RGB, painted and read back; an invalid one gives the fallback. */
function parseColors(colors: readonly string[]): Rgb[] {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  return colors.map((color, i) => {
    ctx.fillStyle = DEFAULT_COLORS[i % DEFAULT_COLORS.length]!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  });
}

/** 0 for greys, 1 for pure colours. */
const chroma = (color: Rgb) => (Math.max(...color) - Math.min(...color)) / 255;
const lightness = ([r, g, b]: Rgb) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;

function buildPalette(colors: readonly string[], key: string): Palette {
  const parsed = parseColors(colors);
  const weight = (color: Rgb) => chroma(color) * (1.1 - lightness(color));
  const strongest = parsed.reduce((best, next) => (weight(next) > weight(best) ? next : best));
  const deep = mix(strongest, [44, 0, 52], 0.66);
  return {
    key,
    strongest,
    deep,
    rays: parsed.map((color) => {
      // Strong colours fold into a darker self, pale ones catch the glow of the strongest.
      const fold = mix(strongest, mix(color, deep, 0.5), Math.min(1, chroma(color) * 1.5));
      return {
        body: rgba(color),
        light: rgba(mix(color, WHITE, 0.3)),
        shade: rgba(mix(color, fold, 0.2)),
        edge: rgba(mix(color, fold, 0.46)),
      };
    }),
  };
}

const setupSwirl: CanvasSetup<SwirlOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  options,
  pointer,
}) => {
  const diagonal = Math.hypot(w, h);
  const focal = diagonal * 1.1;
  const outer = diagonal * 1.4;
  const middle = clamp(Math.min(w, h) * 0.5, diagonal * 0.2, diagonal * 0.36);

  // Closer together near the centre, where the curves are tightest.
  const radii = Float64Array.from(
    { length: SAMPLES },
    (_, i) => outer * (i / (SAMPLES - 1)) ** 2.1,
  );
  const px = new Float64Array(SAMPLES);
  const py = new Float64Array(SAMPLES);

  const lean = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let held = false;
  let rest = 0;
  let turn = 0.2;
  let drift = 0.9;
  /** Extra twist from clicks: a spring that winds up and swings back. */
  let wind = 0;
  let windSpeed = 0;
  let palette: Palette | undefined;

  const idle = () => ({ x: Math.cos(drift) * 0.62, y: Math.sin(drift * 1.37) * 0.6 });
  Object.assign(lean, idle());

  const step = () => {
    const { speed, rays, interactive } = options();
    // One turn takes 48 seconds; many rays at a high speed are held back instead of flickering.
    const perSecond = Math.min(speed / 48, MAX_PASSES / rays);
    turn = (turn + perSecond / 60) % 1;
    drift += 0.0065 * speed;
    if (!interactive) held = false;
    rest = held ? 40 : Math.max(0, rest - 1);
    const goal = rest > 0 ? { x: lean.targetX, y: lean.targetY } : idle();
    const ease = rest > 0 ? 0.07 : 0.02;
    lean.x += (goal.x - lean.x) * ease;
    lean.y += (goal.y - lean.y) * ease;
    windSpeed = (windSpeed - wind * 0.008) * 0.95;
    wind += windSpeed;
  };

  const render = () => {
    const { colors, rays, twist, depth, tilt } = options();
    const key = colors.join("|");
    if (palette?.key !== key) palette = buildPalette(colors, key);
    const { deep, strongest } = palette;

    // The eye of the swirl has to move towards the pointer, whether it lies deep or stands out.
    const angle = ((depth < 0 ? -tilt : tilt) * Math.PI) / 180;
    const ax = lean.y * angle;
    const ay = lean.x * angle;
    const sinX = Math.sin(ax);
    const cosX = Math.cos(ax);
    const sinY = Math.sin(ay);
    const cosY = Math.cos(ay);
    const follow = tilt > 0 ? 0.1 : 0;
    const originX = w / 2 + lean.x * w * follow;
    const originY = h / 2 + lean.y * h * follow;

    const drop = depth * (depth > 0 ? 2.1 : 0.95) * middle;
    const heights = radii.map((r) => -drop * Math.exp(-((r / (middle * 0.72)) ** 1.25)));
    const curls = radii.map((r) => (twist + wind) * TAU * (r / (diagonal / 2)) ** 0.62);

    const project = (x: number, y: number, z: number) => {
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;
      const x2 = x * cosY - z1 * sinY;
      const z2 = x * sinY + z1 * cosY;
      const scale = focal / Math.max(focal * 0.2, focal - z2);
      return { x: originX + x2 * scale, y: originY + y1 * scale, scale };
    };

    const edge = (fraction: number) => {
      const base = (turn + fraction / rays) * TAU;
      for (let i = 0; i < SAMPLES; i += 1) {
        const angle = base + curls[i]!;
        const r = radii[i]!;
        const point = project(Math.cos(angle) * r, Math.sin(angle) * r, heights[i]!);
        px[i] = point.x;
        py[i] = point.y;
      }
    };

    const curve = (at: number, next: number) =>
      ctx.quadraticCurveTo(px[at]!, py[at]!, (px[at]! + px[next]!) / 2, (py[at]! + py[next]!) / 2);

    /** The strip between two fractions of every ray that has the given colour, in one path. */
    const strip = (colorIndex: number, from: number, to: number, fill: string) => {
      ctx.beginPath();
      for (let ray = colorIndex; ray < rays; ray += colors.length) {
        edge(ray + from);
        ctx.moveTo(px[0]!, py[0]!);
        for (let i = 1; i < SAMPLES - 1; i += 1) curve(i, i + 1);
        edge(ray + to);
        ctx.lineTo(px[SAMPLES - 1]!, py[SAMPLES - 1]!);
        for (let i = SAMPLES - 2; i > 0; i -= 1) curve(i, i - 1);
        ctx.closePath();
      }
      ctx.fillStyle = fill;
      ctx.fill();
    };

    // Each colour reaches a little under the next one, so the first never shines through a seam.
    ctx.fillStyle = palette.rays[0]!.body;
    ctx.fillRect(0, 0, w, h);
    palette.rays.forEach((ray, i) => {
      if (i > 0) strip(i, 0, i < colors.length - 1 ? 1.04 : 1, ray.body);
    });
    // Three soft bands per ray turn the flat stripes into rounded sugar ropes.
    palette.rays.forEach((ray, i) => {
      strip(i, 0.16, 0.4, ray.light);
      strip(i, 0.68, 0.87, ray.shade);
      strip(i, 0.86, 1, ray.edge);
    });

    const eye = project(0, 0, heights[0]!);
    const shadow = (radius: number, alpha: number, color: Rgb, power: number) => {
      const fade = ctx.createRadialGradient(eye.x, eye.y, 0, eye.x, eye.y, radius);
      for (let i = 0; i <= 8; i += 1) {
        fade.addColorStop(i / 8, rgba(color, alpha * (1 - i / 8) ** power));
      }
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, w, h);
    };
    if (depth > 0) {
      shadow(middle * 1.25, 0.6 * Math.sqrt(depth), mix(strongest, deep, 0.35), 1.7);
      shadow(middle * 0.62, 0.95 * Math.sqrt(depth), deep, 1.9);
    }
    if (depth < 0) shadow(middle * 0.9, 0.55 * -depth, WHITE, 1.8);

    // A wide sheen slides over the disc against the lean, like light on lacquer.
    const sheenX = w / 2 - lean.x * w * 0.42 - w * 0.12;
    const sheenY = h / 2 - lean.y * h * 0.5 - h * 0.2;
    const sheen = ctx.createRadialGradient(sheenX, sheenY, 0, sheenX, sheenY, diagonal * 0.42);
    sheen.addColorStop(0, "rgba(255,255,255,.3)");
    sheen.addColorStop(0.5, "rgba(255,255,255,.1)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    const rim = ctx.createRadialGradient(
      w / 2,
      h / 2,
      diagonal * 0.3,
      w / 2,
      h / 2,
      diagonal * 0.56,
    );
    rim.addColorStop(0, rgba(deep, 0));
    rim.addColorStop(1, rgba(mix(strongest, deep, 0.3), 0.24));
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, w, h);
  };

  const aim = (event: PointerEvent | MouseEvent) => {
    const point = pointer(event as PointerEvent);
    lean.targetX = clamp((point.x / w) * 2 - 1, -1, 1);
    lean.targetY = clamp((point.y / h) * 2 - 1, -1, 1);
  };
  const onPointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    aim(event);
    held = true;
  };
  const onLeave = () => {
    held = false;
  };
  const onClick = (event: MouseEvent) => {
    const { interactive, motion, twist } = options();
    if (!interactive || motion === "paused") return;
    if (motion === "moving") {
      // Quick clicks add up to a stronger swing, but never to a spin that flickers.
      windSpeed = clamp(windSpeed + (twist < 0 ? -0.022 : 0.022), -0.034, 0.034);
      return;
    }
    // Reduced motion: the disc leans to the tapped point at once, as a still picture.
    aim(event);
    lean.x = lean.targetX;
    lean.y = lean.targetY;
    render();
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onPointer, { signal });
  canvas.addEventListener("pointerdown", onPointer, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });
  canvas.addEventListener("click", onClick, { signal });

  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, nativeSpeed: true });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};

/** A candy swirl of glossy curved rays that turns slowly and leans towards the pointer. */
export function SwirlBackground({
  colors = DEFAULT_COLORS,
  rays = 24,
  twist = 0.65,
  depth = 0.7,
  tilt = 24,
  interactive = true,
  speed,
  ...rest
}: SwirlBackgroundProps) {
  const repaint = useRef<(() => void) | null>(null);
  const stopped = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const list = colors.length > 1 ? colors.slice(0, 8) : DEFAULT_COLORS;
  const count = list.length * Math.max(1, Math.round(toInt(rays, 24, 4, 48) / list.length));
  const rate = toNumber(speed, 1, 0, 4);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new look redraws a paused scene
  useEffect(() => repaint.current?.(), [list.join("|"), count, twist, depth, tilt]);

  return (
    <CanvasHost
      {...rest}
      speed={speed}
      setup={setupSwirl}
      options={{
        colors: list,
        rays: count,
        twist: toNumber(twist, 0.65, -2, 2),
        depth: toNumber(depth, 0.7, -1, 1),
        tilt: toNumber(tilt, 24, 0, 35),
        interactive: Boolean(interactive),
        speed: rate,
        motion: rest.paused || rate === 0 ? "paused" : stopped ? "reduced" : "moving",
        repaint,
      }}
      followsPointer={Boolean(interactive)}
      defaultHeight={380}
      label="Slowly turning candy swirl"
    />
  );
}
