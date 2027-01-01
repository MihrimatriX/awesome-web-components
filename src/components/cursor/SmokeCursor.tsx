"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, TAU, toNumber } from "../core/utils";
import { createSmokeField } from "./SmokeCursorField";

export interface SmokeCursorProps extends Omit<CanvasEffectProps, "color">, InteractiveProps {
  /** Smoke in the light. Any CSS colour. @default "#f6ecdf" */
  color?: string;
  /** Smoke in its own shadow. @default "#4a7f9c" */
  shadeColor?: string;
  /** Glow of the tip on the fresh smoke around it. @default "#ff8a4c" */
  emberColor?: string;
  /** How thick the smoke is, from a faint haze to a heavy cloud. @default 1 */
  density?: number;
  /** Width of the plume. @default 1 */
  size?: number;
  /** How fast it climbs: 0 hangs in the air, a negative value sinks. @default 1 */
  rise?: number;
  /** How much it curls. @default 1 */
  swirl?: number;
  /** Background colour. @default "#0f2730" */
  background?: string;
}

interface SmokeOptions {
  color: string;
  shadeColor: string;
  emberColor: string;
  density: number;
  size: number;
  rise: number;
  swirl: number;
  background: string;
  interactive: boolean;
  /** Paused or reduced motion: input is ignored, so the still picture stays whole. */
  still: boolean;
  /** Filled in by the scene, so a still component can show changed props. */
  repaint: RefObject<(() => void) | null>;
}

type Rgb = [number, number, number];

const DEFAULTS = {
  color: "#f6ecdf",
  shadeColor: "#4a7f9c",
  emberColor: "#ff8a4c",
  background: "#0f2730",
};
const MAX_CELLS = 62000;
/** Radius of the plume in px on a medium box. */
const PLUME = 27;
/** Opacity for every thickness, looked up instead of computed per cell. */
const OPACITY_STEPS = 1024;
const MAX_THICKNESS = 6;
const OPACITY = Float32Array.from(
  { length: OPACITY_STEPS + 1 },
  (_, i) => 1 - Math.exp((-i / OPACITY_STEPS) * MAX_THICKNESS),
);

const surface = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d") };
};

function toRgb(color: string, fallback: string): Rgb {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  // Kept off the graphics card: reading one pixel back from there stalls the page.
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [255, 255, 255];
  ctx.fillStyle = CSS.supports("color", color) ? color : fallback;
  ctx.fillRect(0, 0, 1, 1);
  const [red, green, blue] = ctx.getImageData(0, 0, 1, 1).data;
  return [red!, green!, blue!];
}

const setupSmoke: CanvasSetup<SmokeOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  density: budget,
  scale,
  options,
  pointer,
  still,
}) => {
  const cell = Math.max(2, Math.sqrt((w * h) / (MAX_CELLS * budget)));
  const columns = Math.max(16, Math.ceil(w / cell));
  const rows = Math.max(16, Math.ceil(h / cell));
  const field = createSmokeField(columns, rows);
  const picture = surface(columns, rows);
  const pixels = picture.ctx?.createImageData(columns, rows);
  const sunlight = new Float32Array(columns + 2);
  const nextSunlight = new Float32Array(columns + 2);
  const unit = clamp(scale, 0.6, 1.5);

  const tip = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };
  let phase = 3.9;
  /** Steps left to play at double pace, so the picture fills up soon after it appears. */
  let hurry = 110;
  let following = false;
  let idleFor = 1000;
  let breath = 0;
  let burst = 0;
  /** How visible the self-steering ember is. The real pointer replaces it. */
  let ember = 1;

  /** Slow loops through the lower part: the smoke needs the room above. */
  const curve = (t: number) => ({
    x: w * (0.5 + Math.sin(t) * 0.26),
    y: h * (0.69 + Math.sin(t * 2 + 0.3) * 0.17 + Math.sin(t * 0.5) * 0.05),
  });

  const reacts = () => options().interactive && !options().still;
  const onMove = (event: PointerEvent) => {
    if (!reacts()) return;
    const at = pointer(event);
    if (!following) Object.assign(tip, at);
    Object.assign(goal, at);
    following = true;
  };
  const onDown = (event: PointerEvent) => {
    if (!reacts()) return;
    onMove(event);
    burst = 1;
  };
  const onLeave = () => {
    if (!following) return;
    following = false;
    idleFor = 0;
  };
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onDown, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  /** A click coughs out a ring of smoke, over the next few steps. */
  const cough = () => {
    const radius = (PLUME * unit * options().size) / cell;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * TAU + breath;
      const out = radius * (1.2 + (1 - burst) * 3);
      field.puff(
        tip.x / cell + Math.cos(angle) * out,
        tip.y / cell + Math.sin(angle) * out,
        radius * 1.1,
        0.16 * burst,
        Math.cos(angle) * 0.9 * burst,
        Math.sin(angle) * 0.9 * burst,
      );
    }
    burst *= 0.8;
  };

  const emit = (fromX: number, fromY: number) => {
    const { size } = options();
    const dx = tip.x - fromX;
    const dy = tip.y - fromY;
    const distance = Math.hypot(dx, dy);
    const radius = (PLUME * unit * size) / cell;
    breath += 0.11;
    // Uneven breaths and a tip that trembles: an even flow would draw a tube.
    const flow = 0.75 + 0.45 * Math.sin(breath) * Math.sin(breath * 0.37 + 1);
    const puffs = clamp(Math.ceil(distance / (radius * cell * 0.7)), 1, 14);
    for (let i = 1; i <= puffs; i += 1) {
      const t = i / puffs;
      const tremble = Math.sin(breath * 2.3 + i) * radius * 0.35;
      field.puff(
        (fromX + dx * t) / cell + tremble,
        (fromY + dy * t) / cell + Math.cos(breath * 1.7 + i) * radius * 0.2,
        radius * (0.8 + 0.25 * Math.sin(breath * 1.3 + i * 2)),
        (0.2 + 0.1 * Math.min(3, distance / (radius * cell))) * flow,
        ((dx / cell) * 0.16) / puffs + Math.sin(breath * 0.9) * 0.05,
        ((dy / cell) * 0.16) / puffs - 0.02,
      );
    }
  };

  const advance = () => {
    const { rise, swirl, interactive } = options();
    const fromX = tip.x;
    const fromY = tip.y;
    if (following && interactive) {
      tip.x += (goal.x - tip.x) * 0.55;
      tip.y += (goal.y - tip.y) * 0.55;
      ember *= 0.9;
      emit(fromX, fromY);
    } else {
      idleFor += 1;
      if (idleFor > 50) {
        phase += 0.021 + 0.009 * Math.cos(phase * 2);
        const point = curve(phase);
        const ease = Math.min(1, 0.02 + (idleFor - 50) * 0.002);
        tip.x += (point.x - tip.x) * ease;
        tip.y += (point.y - tip.y) * ease;
        ember += (1 - ember) * 0.05;
        emit(fromX, fromY);
      }
    }
    // Not part of `emit`: a quick tap is over before its ring is.
    if (burst > 0.02) cough();
    field.step(rise, swirl);
  };

  const step = () => {
    advance();
    if (hurry > 0 && !following) {
      hurry -= 1;
      advance();
    }
  };

  let look = "";
  let lit: Rgb = [0, 0, 0];
  let shade: Rgb = [0, 0, 0];
  let warm: Rgb = [0, 0, 0];

  const render = () => {
    const { color, shadeColor, emberColor, background, density } = options();
    const wanted = `${color}|${shadeColor}|${emberColor}|${background}`;
    if (wanted !== look) {
      look = wanted;
      lit = toRgb(color, DEFAULTS.color);
      shade = toRgb(shadeColor, DEFAULTS.shadeColor);
      warm = toRgb(emberColor, DEFAULTS.emberColor);
      const base = CSS.supports("color", background) ? background : DEFAULTS.background;
      canvas.style.background = `radial-gradient(ellipse 75% 90% at 24% 0%, rgba(${lit.join(",")},.2), transparent 75%), radial-gradient(ellipse 90% 80% at 85% 110%, rgba(${shade.join(",")},.3), transparent 75%), ${base}`;
    }
    if (!picture.ctx || !pixels) return;

    const { smoke, heat } = field;
    const { data } = pixels;
    const thickness = (density * 1.5 * OPACITY_STEPS) / MAX_THICKNESS;
    const shadow = 0.085 * density * Math.min(2, cell / 2.4);
    sunlight.fill(1);
    let at = 0;
    for (let row = 0; row < rows; row += 1) {
      // Dissolves towards the top edge instead of being cut off by it.
      const body = Math.min(1, (row + 1) / (rows * 0.2)) * thickness;
      for (let column = 0; column < columns; column += 1, at += 1) {
        const thick = smoke[at]!;
        // Light falls from the upper left and is used up by the smoke it passes.
        const light = sunlight[column]! * 0.55 + sunlight[column + 1]! * 0.45;
        const pixel = at * 4;
        if (thick < 0.003) {
          nextSunlight[column + 1] = light + (1 - light) * 0.03;
          data[pixel + 3] = 0;
          continue;
        }
        nextSunlight[column + 1] = light / (1 + thick * shadow) + (1 - light) * 0.02;
        const index = thick * body;
        const opacity = OPACITY[index >= OPACITY_STEPS ? OPACITY_STEPS : index | 0]!;
        // The side of a billow that faces the light is brighter.
        const slope =
          row > 1 && column > 1
            ? (thick - smoke[at - columns * 2 - 1]!) * 0.9 + (thick - smoke[at - 2]!) * 0.5
            : 0;
        let bright = 0.12 + light * light * 0.9 + slope * 0.5;
        bright = bright < 0 ? 0 : Math.min(bright, 1.15);
        const glow = heat[at]!;
        const fire = glow * glow * 0.8;
        const own = 1 - fire * 0.75;
        data[pixel] = (shade[0] + (lit[0] - shade[0]) * bright) * own + warm[0] * fire;
        data[pixel + 1] = (shade[1] + (lit[1] - shade[1]) * bright) * own + warm[1] * fire;
        data[pixel + 2] = (shade[2] + (lit[2] - shade[2]) * bright) * own + warm[2] * fire;
        data[pixel + 3] = opacity * 255;
      }
      nextSunlight[0] = 1;
      sunlight.set(nextSunlight);
    }
    picture.ctx.putImageData(pixels, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(picture.canvas, 0, 0, columns * cell, rows * cell);

    if (ember > 0.02) {
      const reach = 26 * unit;
      const glow = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, reach);
      const rgb = warm.join(",");
      glow.addColorStop(0, "rgba(255,255,255,1)");
      glow.addColorStop(0.09, `rgba(${rgb},1)`);
      glow.addColorStop(0.2, `rgba(${rgb},.4)`);
      glow.addColorStop(1, `rgba(${rgb},0)`);
      ctx.globalAlpha = ember;
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = glow;
      ctx.fillRect(tip.x - reach, tip.y - reach, reach * 2, reach * 2);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }
  };

  Object.assign(tip, curve(phase));
  Object.assign(goal, tip);
  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: still ? 160 : 60 });

  return () => {
    stop();
    events.abort();
    if (repaint.current === render) repaint.current = null;
  };
};

/** The pointer draws thick, curling smoke that rolls in its own shadow, rises and thins out. */
export function SmokeCursor({
  color = DEFAULTS.color,
  shadeColor = DEFAULTS.shadeColor,
  emberColor = DEFAULTS.emberColor,
  density = 1,
  size = 1,
  rise = 1,
  swirl = 1,
  background = DEFAULTS.background,
  interactive = true,
  ...rest
}: SmokeCursorProps) {
  const repaint = useRef<(() => void) | null>(null);
  const still = useMotionPaused(rest.paused, rest.respectReducedMotion);
  const options: SmokeOptions = {
    color,
    shadeColor,
    emberColor,
    density: toNumber(density, 1, 0, 4),
    size: toNumber(size, 1, 0.3, 4),
    rise: toNumber(rise, 1, -3, 5),
    swirl: toNumber(swirl, 1, 0, 3),
    background,
    interactive: Boolean(interactive),
    still,
    repaint,
  };
  const look = [color, shadeColor, emberColor, background, options.density].join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: a paused canvas has no loop to pick these up
  useEffect(() => {
    repaint.current?.();
  }, [look]);

  return (
    <CanvasHost
      {...rest}
      setup={setupSmoke}
      options={options}
      followsPointer={options.interactive}
      defaultHeight={380}
      label="Curling smoke drawn by the pointer"
    />
  );
}
