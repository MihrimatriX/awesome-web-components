"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, seededRandom, TAU, toNumber } from "../core/utils";

export interface FlashlightGridProps extends CanvasEffectProps, InteractiveProps {
  /** Colour the torch starts with. White or grey gives a plain white torch. @default "#35f2a0" */
  color?: string;
  /** Degrees of hue the light turns while it travels 100px. 0 keeps one colour. @default 24 */
  hueShift?: number;
  /** Width of a tile in px. Smaller boxes get smaller tiles. @default 92 */
  tileSize?: number;
  /** How far the light reaches, in tiles. @default 2.9 */
  reach?: number;
  /** Seconds a lamp left by a click keeps burning. @default 7 */
  lampLife?: number;
  /** Colour of the wall. @default "#1b1c21" */
  background?: string;
}

interface FlashlightOptions {
  color: string;
  hueShift: number;
  tileSize: number;
  reach: number;
  lampLife: number;
  background: string;
  interactive: boolean;
  /** Filled in by the scene, so a still component can show changed props. */
  repaint: RefObject<(() => void) | null>;
}

interface Tile {
  x: number;
  y: number;
  /** -1 for a tile that sits sunk in the wall: its bevels face inwards. */
  side: 1 | -1;
}

interface Light {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** Where the picture's corner sits on the wall, snapped to whole device pixels. */
  ox: number;
  oy: number;
}

interface Lamp {
  light: Light;
  x: number;
  y: number;
  /** How far the torch had come when the lamp was left: decides its hue. */
  travelled: number;
  color: string;
  age: number;
  life: number;
  flicker: number;
}

const MAX_LAMPS = 7;
/** Steps without a pointer before the torch starts wandering by itself again. */
const IDLE_STEPS = 150;
const EDGE_STOPS = 4;

function newCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return { canvas, ctx: canvas.getContext("2d") as CanvasRenderingContext2D };
}

/** Hue (0-360) and saturation (0-100) of any CSS colour, read back from a pixel. */
function readHue(color: string): { hue: number; saturation: number } {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  // Kept off the graphics card: reading one pixel back from there stalls the page.
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { hue: 0, saturation: 0 };
  ctx.fillStyle = "#35f2a0";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  if (max === 0 || range / max < 0.06) return { hue: 0, saturation: 0 };
  let hue = (r - g) / range + 4;
  if (max === r) hue = (g - b) / range;
  else if (max === g) hue = (b - r) / range + 2;
  return { hue: hue * 60, saturation: clamp((range / max) * 125, 35, 100) };
}

const setupFlashlight: CanvasSetup<FlashlightOptions> = ({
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
  const { tileSize, background } = options();
  const cols = Math.max(2, Math.round(w / (tileSize * scale)));
  const size = w / cols;
  const rows = Math.ceil(h / size);
  const top = (h - rows * size) / 2;
  const gap = Math.max(0.75, size * 0.016);
  const bevel = Math.max(2, size * 0.062);

  // Everything that never changes is drawn once: the unlit wall, and a mask with the
  // brushed tile faces that decides how much light each spot throws back.
  const wall = newCanvas(w * dpr, h * dpr);
  const faces = newCanvas(w * dpr, h * dpr);
  const tiles: Tile[] = [];
  const random = seededRandom(11);

  const brushed = (horizontal: boolean) => {
    const px = Math.max(8, Math.round(size * dpr));
    const sprite = newCanvas(px, px);
    const c = sprite.ctx;
    c.fillStyle = "rgba(255,255,255,.5)";
    c.fillRect(0, 0, px, px);
    for (let i = 0; i < px * 1.6; i += 1) {
      const long = px * (0.15 + random() * 0.7);
      const along = random() * px - long / 2;
      const across = random() * px;
      c.fillStyle = `rgba(255,255,255,${(random() * 0.3).toFixed(2)})`;
      if (horizontal) c.fillRect(along, across, long, 1);
      else c.fillRect(across, along, 1, long);
    }
    return sprite.canvas;
  };
  const textures = [brushed(true), brushed(false), brushed(true), brushed(false)];

  const buildWall = () => {
    const c = wall.ctx;
    c.scale(dpr, dpr);
    faces.ctx.scale(dpr, dpr);
    c.fillStyle = background;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(0,0,0,.62)";
    c.fillRect(0, 0, w, h);

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const x = col * size + gap;
        const y = top + row * size + gap;
        const inner = size - gap * 2;
        const side = random() < 0.16 ? -1 : 1;
        tiles.push({ x, y, side });

        c.fillStyle = background;
        c.fillRect(x, y, inner, inner);
        // Raised tiles catch the faint room light on top, sunk ones at the bottom.
        const shades = side > 0 ? [0.075, 0.04, -0.3, -0.18] : [-0.34, -0.22, 0.06, 0.03];
        shades.forEach((shade, edge) => {
          edgePath(c, x, y, inner, edge);
          c.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade})`;
          c.fill();
        });
        const face = inner - bevel * 2;
        const tone = c.createLinearGradient(x, y, x + inner * 0.4, y + inner);
        const lift = (side > 0 ? 0.05 : 0.0) + random() * 0.025;
        tone.addColorStop(0, `rgba(255,255,255,${lift.toFixed(3)})`);
        tone.addColorStop(1, `rgba(0,0,0,${side > 0 ? 0.12 : 0.26})`);
        c.fillStyle = tone;
        c.fillRect(x + bevel, y + bevel, face, face);

        faces.ctx.globalAlpha = side > 0 ? 1 : 0.55;
        faces.ctx.drawImage(textures[Math.floor(random() * 4)]!, x + bevel, y + bevel, face, face);
      }
    }
    const shade = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
    shade.addColorStop(0.45, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,.5)");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  };

  /** One bevel of a tile with mitred corners. 0 top, 1 left, 2 bottom, 3 right. */
  function edgePath(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    inner: number,
    edge: number,
    depth = bevel,
  ) {
    const far = inner - depth;
    c.beginPath();
    if (edge === 0) {
      c.moveTo(x, y);
      c.lineTo(x + inner, y);
      c.lineTo(x + far, y + depth);
      c.lineTo(x + depth, y + depth);
    } else if (edge === 1) {
      c.moveTo(x, y);
      c.lineTo(x + depth, y + depth);
      c.lineTo(x + depth, y + far);
      c.lineTo(x, y + inner);
    } else if (edge === 2) {
      c.moveTo(x, y + inner);
      c.lineTo(x + depth, y + far);
      c.lineTo(x + far, y + far);
      c.lineTo(x + inner, y + inner);
    } else {
      c.moveTo(x + inner, y);
      c.lineTo(x + inner, y + inner);
      c.lineTo(x + far, y + far);
      c.lineTo(x + far, y + depth);
    }
    c.closePath();
  }
  buildWall();

  const reach = () => options().reach * size;
  const bloom = newCanvas(1, 1);

  const newLight = (): Light => ({ ...newCanvas(1, 1), ox: 0, oy: 0 });

  /**
   * Draws what one light does to the wall around it. Each bevel is lit by its angle to the
   * light, so raised tiles shine on the near side and sunk ones on the far side.
   */
  const paintLight = (
    light: Light,
    x: number,
    y: number,
    radius: number,
    hue: number,
    saturation: number,
  ) => {
    const c = light.ctx;
    const side = Math.ceil(radius * 2 * dpr);
    if (light.canvas.width !== side) {
      light.canvas.width = side;
      light.canvas.height = side;
    }
    light.ox = Math.round((x - radius) * dpr) / dpr;
    light.oy = Math.round((y - radius) * dpr) / dpr;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, side, side);
    c.setTransform(dpr, 0, 0, dpr, -light.ox * dpr, -light.oy * dpr);

    const pool = c.createRadialGradient(x, y, 0, x, y, radius);
    pool.addColorStop(0, `hsla(${hue},${saturation}%,62%,.5)`);
    pool.addColorStop(0.16, `hsla(${hue + 8},${saturation}%,54%,.27)`);
    pool.addColorStop(0.45, `hsla(${hue + 26},${saturation}%,46%,.09)`);
    pool.addColorStop(1, `hsla(${hue + 50},${saturation}%,40%,0)`);
    c.fillStyle = pool;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    c.globalCompositeOperation = "destination-in";
    c.drawImage(faces.canvas, 0, 0, w, h);
    c.globalCompositeOperation = "lighter";

    const inner = size - gap * 2;
    const height = size * 0.3;
    for (const tile of tiles) {
      if (
        tile.x > x + radius ||
        tile.y > y + radius ||
        tile.x + inner < x - radius ||
        tile.y + inner < y - radius
      )
        continue;

      for (let edge = 0; edge < 4; edge += 1) {
        const across = edge % 2 === 0;
        const x0 = tile.x + (edge === 3 ? inner : 0);
        const y0 = tile.y + (edge === 2 ? inner : 0);
        const outwards = (edge < 2 ? -1 : 1) * tile.side;
        const gradient = c.createLinearGradient(
          x0,
          y0,
          x0 + (across ? inner : 0),
          y0 + (across ? 0 : inner),
        );
        let brightest = 0;
        for (let i = 0; i <= EDGE_STOPS; i += 1) {
          const at = i / EDGE_STOPS;
          const dx = x - (x0 + (across ? inner * at : 0));
          const dy = y - (y0 + (across ? 0 : inner * at));
          const d2 = dx * dx + dy * dy;
          const near = d2 / (radius * radius);
          let power = 0;
          if (near < 1) {
            const facing =
              ((across ? dy : dx) * outwards + height * 0.35) / Math.sqrt(d2 + height * height);
            power = Math.max(0, facing) * ((1 - near) * (1 - near)) * (1.7 / (1 + near * 3.5));
          }
          brightest = Math.max(brightest, power);
          gradient.addColorStop(
            at,
            `hsla(${(hue + Math.sqrt(near) * 62).toFixed(0)},${saturation}%,${(52 + Math.min(1, power) * 22).toFixed(0)}%,${Math.min(1, power).toFixed(3)})`,
          );
        }
        if (brightest < 0.012) continue;
        c.fillStyle = gradient;
        edgePath(c, tile.x, tile.y, inner, edge);
        c.fill();
        // The lip of the bevel catches it once more.
        edgePath(c, tile.x, tile.y, inner, edge, Math.max(1, bevel * 0.24));
        c.fill();
      }
    }

    // Bloom: a tiny copy of the picture, blown up again over itself.
    const small = Math.max(4, Math.round(side / (9 * dpr)));
    bloom.canvas.width = small;
    bloom.canvas.height = small;
    bloom.ctx.imageSmoothingQuality = "high";
    bloom.ctx.drawImage(light.canvas, 0, 0, small, small);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 0.55;
    c.imageSmoothingQuality = "high";
    c.drawImage(bloom.canvas, 0, 0, side, side);
    c.globalAlpha = 1;
  };

  const lookOf = ({ color, hueShift, reach: far }: FlashlightOptions) =>
    `${color}|${hueShift}|${far}`;
  let look = lookOf(options());
  let base = readHue(options().color);
  const torch = newLight();
  const at = { x: w * 0.3, y: h * 0.5, power: 0 };
  const target = { x: at.x, y: at.y, on: true };
  const spare: Light[] = [];
  const lamps: Lamp[] = [];
  let travelled = 0;
  let time = 0;
  let idle = IDLE_STEPS;
  let nextLamp = 40;

  const hueNow = (distance = travelled) => base.hue + (distance / 100) * options().hueShift;

  const lightLamp = (lamp: Lamp) => {
    const hue = hueNow(lamp.travelled);
    paintLight(lamp.light, lamp.x, lamp.y, reach() * 0.78, hue, base.saturation);
    lamp.color = `hsl(${hue.toFixed(0)},${base.saturation}%,72%)`;
  };

  const addLamp = (x: number, y: number, age = 0) => {
    if (lamps.length >= MAX_LAMPS) spare.push(lamps.shift()!.light);
    const lamp: Lamp = {
      light: spare.pop() ?? newLight(),
      x,
      y,
      travelled,
      color: "",
      age,
      life: options().lampLife * 60,
      flicker: lamps.length * 1.7 + time,
    };
    lightLamp(lamp);
    lamps.push(lamp);
  };

  /** The torch's own tour: slow loops that cross the whole wall. */
  const wander = (t: number) => ({
    x: w * (0.5 + 0.36 * Math.sin(t * 0.0113 - 0.9) + 0.06 * Math.sin(t * 0.031)),
    y: h * (0.5 + 0.3 * Math.sin(t * 0.0179 + 0.5)),
  });

  const step = () => {
    time += 1;
    const live = options();
    const byHand = live.interactive && idle < IDLE_STEPS;
    if (!byHand) {
      Object.assign(target, wander(time), { on: true });
      nextLamp -= 1;
      if (nextLamp <= 0 && live.lampLife > 0) {
        addLamp(at.x, at.y);
        nextLamp = 130;
      }
    } else if (!target.on) idle += 1;

    const follow = byHand ? 0.2 : 0.08;
    const dx = (target.x - at.x) * follow;
    const dy = (target.y - at.y) * follow;
    at.x += dx;
    at.y += dy;
    at.power += ((target.on ? 1 : 0) - at.power) * 0.08;
    travelled += Math.hypot(dx, dy);

    for (let i = lamps.length - 1; i >= 0; i -= 1) {
      const lamp = lamps[i]!;
      lamp.age += 1;
      if (lamp.age >= lamp.life) {
        spare.push(lamp.light);
        lamps.splice(i, 1);
      }
    }
  };

  const drawLight = (light: Light, alpha: number) => {
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(
      light.canvas,
      light.ox,
      light.oy,
      light.canvas.width / dpr,
      light.canvas.height / dpr,
    );
  };

  const render = () => {
    if (lookOf(options()) !== look) {
      look = lookOf(options());
      base = readHue(options().color);
      for (const lamp of lamps) lightLamp(lamp);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.drawImage(wall.canvas, 0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    const bead = clamp(size * 0.045, 2, 6);
    for (const lamp of lamps) {
      const left = (lamp.life - lamp.age) / 60;
      // Strikes quickly, burns with a slight flutter and gutters out over the last second.
      const glow =
        Math.min(1, lamp.age / 9) *
        clamp(left / 1.4, 0, 1) ** 1.5 *
        (0.94 + 0.06 * Math.sin(time * 0.13 + lamp.flicker) * Math.sin(time * 0.071));
      drawLight(lamp.light, glow);
      ctx.fillStyle = lamp.color;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, bead * (1 + 1.2 * Math.max(0, 1 - lamp.age / 14)), 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, bead * 0.55, 0, TAU);
      ctx.fill();
    }

    if (at.power > 0.01) {
      paintLight(torch, at.x, at.y, reach(), hueNow(), base.saturation);
      drawLight(torch, at.power);
    }
    ctx.globalAlpha = 1;
  };

  const onMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    const point = pointer(event);
    // Coming out of the dark the torch appears under the pointer instead of flying in.
    if (at.power < 0.05) Object.assign(at, point);
    Object.assign(target, point, { on: true });
    idle = 0;
  };
  const onLeave = () => {
    target.on = false;
  };
  const onClick = (event: MouseEvent) => {
    if (!options().interactive || options().lampLife <= 0) return;
    const point = pointer(event as PointerEvent);
    addLamp(point.x, point.y);
  };
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onMove, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });
  canvas.addEventListener("click", onClick, { signal });

  // The box opens with lamps already burning, so the wall is never seen all black.
  const places = [
    [0.82, 0.32],
    [0.17, 0.2],
    [0.72, 0.84],
  ] as const;
  if (options().lampLife > 0) {
    places.slice(0, still ? 3 : 2).forEach(([px, py], index) => {
      travelled = 250 + index * 330;
      addLamp(w * px, h * py, 20 + (1 - index) * 40);
    });
  }
  travelled = 0;
  Object.assign(at, still ? { x: w * 0.38, y: h * 0.52 } : wander(0), { power: 1 });

  const { repaint } = options();
  repaint.current = render;
  const stop = loop(step, { render, warmup: still ? 0 : 1 });

  return () => {
    stop();
    events.abort();
    if (repaint.current === render) repaint.current = null;
  };
};

/** A dark wall of bevelled tiles whose edges only catch coloured light near the pointer. */
export function FlashlightGrid({
  color = "#35f2a0",
  hueShift = 24,
  tileSize = 92,
  reach = 2.9,
  lampLife = 7,
  background = "#1b1c21",
  interactive = true,
  ...rest
}: FlashlightGridProps) {
  const tile = toNumber(tileSize, 92, 24, 400);
  const turn = toNumber(hueShift, 24, -360, 360);
  const far = toNumber(reach, 2.9, 1, 6);
  const repaint = useRef<(() => void) | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a paused canvas has no loop to pick these up
  useEffect(() => {
    repaint.current?.();
  }, [color, turn, far]);

  return (
    <CanvasHost
      {...rest}
      setup={setupFlashlight}
      options={{
        color,
        hueShift: turn,
        tileSize: tile,
        reach: far,
        lampLife: toNumber(lampLife, 7, 0, 60),
        background,
        interactive: Boolean(interactive),
        repaint,
      }}
      resetKey={`${tile}|${background}`}
      followsPointer={Boolean(interactive)}
      defaultHeight={400}
      label="A dark wall of tiles lit by a coloured torch"
    />
  );
}
