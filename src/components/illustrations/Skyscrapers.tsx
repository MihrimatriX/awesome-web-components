"use client";

import { type RefObject, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { seededRandom, toNumber } from "../core/utils";
import {
  cityTone,
  drawFacade,
  drawMist,
  drawRoof,
  FACADES,
  mistAt,
  mix,
  type Rgb,
  ROOFS,
  readColor,
  rgba,
  type Side,
} from "./SkyscrapersArt";

export interface SkyscrapersProps extends CanvasEffectProps, InteractiveProps {
  /** Tower colours, dealt out at random. @default ["#ffd9c0", "#f9b9c3", "#cdb7f5", "#a9c9f7", "#9fe3d0", "#f6ecaa"] */
  colors?: string[];
  /** Mist and streets between the towers. @default "#35298a" */
  background?: string;
  /**
   * Size of a building plot; larger means fewer, bigger towers (0.5–2). Very small plots
   * grow a little in big boxes, so the wave stays smooth. @default 1
   */
  towerSize?: number;
  /** How far the wave lifts the towers; 0 keeps a still skyline (0–1.5). @default 1 */
  wave?: number;
}

interface CityOptions {
  colors: string[];
  background: string;
  towerSize: number;
  wave: number;
  interactive: boolean;
  /** Survives a rebuild, so a new colour does not restart the wave. */
  clock: RefObject<number>;
}

interface Tower {
  column: number;
  row: number;
  /** Footprint inside the plot, in plots. */
  x: number;
  y: number;
  width: number;
  depth: number;
  /** Personal share of the full height, 0–1. */
  rank: number;
  color: number;
  walls: Record<Side, HTMLCanvasElement>;
  roof: number;
  roofArt: HTMLCanvasElement;
  z: number;
  /** Extra height from the pointer and from clicks, 0–1. */
  lift: number;
}

interface Ripple {
  column: number;
  row: number;
  age: number;
}

const DEFAULT_COLORS = ["#ffd9c0", "#f9b9c3", "#cdb7f5", "#a9c9f7", "#9fe3d0", "#f6ecaa"];
const DEFAULT_BACKGROUND = "#35298a";
/** Height over width of a plot on screen: the camera looks down at about 35 degrees. */
const TILT = 0.58;
/** Plots a shadow crosses for a tower one full height taller. */
const SHADOW_REACH = 1.5;
const RIPPLE_STEPS = 150;
/** The highest a wall can get, in full heights. */
const REACH = 1.55;
/** Every tower costs five pictures per frame; past this many the wave stutters. */
const MOST_TOWERS = 400;
const VEILS = 24;
const WHITE: Rgb = [255, 255, 255];

const fullHeight = (half: number, h: number) => Math.min(half * 4.4, h * 0.72);

/** Half the width of a plot on screen: what was asked for, or more where that needs too many towers. */
function plotSize(w: number, h: number, wanted: number, most: number): number {
  let half = wanted;
  const towers = () =>
    ((w + half * 2) * (h + fullHeight(half, h) * REACH + half * TILT * 2)) /
    (half * half * TILT * 2);
  while (towers() > most) half *= 1.04;
  return half;
}

const setupCity: CanvasSetup<CityOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  density,
  scale,
  options,
  pointer,
}) => {
  const settings = options();
  const half = plotSize(w, h, 60 * scale * settings.towerSize, MOST_TOWERS * density);
  const tilt = half * TILT;
  const full = fullHeight(half, h);
  const reach = full * REACH;
  const mistTop = full * 0.62;

  const fog = readColor(settings.background, DEFAULT_BACKGROUND);
  const tone = cityTone(fog);
  const palette = settings.colors.map((color, index) =>
    readColor(color, DEFAULT_COLORS[index % DEFAULT_COLORS.length]!),
  );
  const mist = drawMist(tone, mistTop);

  const facades = new Map<string, HTMLCanvasElement>();
  const facade = (index: number, side: Side, pattern: number) => {
    const key = `${index}|${side}|${pattern}`;
    let wall = facades.get(key);
    if (!wall) {
      wall = drawFacade(palette[index]!, tone, side, pattern, half, reach, dpr);
      facades.set(key, wall);
    }
    return wall;
  };

  const roofs = new Map<number, HTMLCanvasElement>();
  const roofPicture = (index: number, kind: number) => {
    const key = index * ROOFS + kind;
    let picture = roofs.get(key);
    if (!picture) {
      picture = drawRoof(palette[index]!, tone, kind, half * 1.3 * dpr);
      roofs.set(key, picture);
    }
    return picture;
  };

  // Screen position of a point on the ground: one plot right goes down-right, one row down-left.
  const originX = w / 2;
  const originY = h / 2 + full * 0.34;
  const screenX = (x: number, y: number) => originX + (x - y) * half;
  const screenY = (x: number, y: number) => originY + (x + y) * tilt;

  const towers: Tower[] = [];
  const byPlot = new Map<string, Tower>();
  const span = Math.ceil((w / half + (h + reach) / tilt) / 2) + 2;
  for (let depth = -span; depth <= span * 2; depth += 1) {
    for (let side = -span; side <= span; side += 1) {
      if ((depth + side) % 2 !== 0) continue;
      const column = (depth + side) / 2;
      const row = (depth - side) / 2;
      const px = screenX(column + 0.5, row + 0.5);
      const py = screenY(column + 0.5, row + 0.5);
      if (px < -half || px > w + half || py < -tilt || py > h + reach + tilt) continue;
      // Seeded by place: resizing keeps every tower where it was.
      const random = seededRandom((column + 512) * 4099 + row * 31 + 7);
      random();
      const color = Math.floor(random() * palette.length);
      const pattern = Math.floor(random() * FACADES);
      const width = 0.7 + random() * 0.2;
      const length = 0.7 + random() * 0.2;
      const rank = random();
      const roof = Math.floor(random() * ROOFS);
      const tower: Tower = {
        column,
        row,
        x: column + (1 - width) * 0.5,
        y: row + (1 - length) * 0.5,
        width,
        depth: length,
        rank,
        color,
        walls: {
          left: facade(color, "left", pattern),
          right: facade(color, "right", pattern),
        },
        roof,
        roofArt: roofPicture(color, roof),
        z: 0,
        lift: 0,
      };
      towers.push(tower);
      byPlot.set(`${column}|${row}`, tower);
    }
  }
  // Every tower stays on its own plot, so this order alone makes all overlaps right.
  towers.sort((a, b) => a.column + a.row - (b.column + b.row));
  const windward = towers.map((tower) =>
    [1, 2, 3].map((n) => byPlot.get(`${tower.column - n}|${tower.row}`)),
  );

  let finger: { column: number; row: number } | null = null;
  const ripples: Ripple[] = [];
  const plotAt = (event: PointerEvent) => {
    const point = pointer(event);
    const dx = (point.x - originX) / half;
    // Measured at a middling roof height, where the eye sees the pointer touch the city.
    const dy = (point.y + full * 0.42 - originY) / tilt;
    return { column: (dx + dy) / 2 - 0.5, row: (dy - dx) / 2 - 0.5 };
  };
  const events = new AbortController();
  const { signal } = events;
  const onMove = (event: PointerEvent) => {
    finger = options().interactive ? plotAt(event) : null;
  };
  const onDown = (event: PointerEvent) => {
    if (!options().interactive) return;
    if (ripples.length > 4) ripples.shift();
    ripples.push({ ...plotAt(event), age: 0 });
  };
  const onLeave = () => {
    finger = null;
  };
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onDown, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });
  canvas.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerType !== "mouse") finger = null;
    },
    { signal },
  );

  const { clock } = settings;
  let settled = false;
  const step = () => {
    clock.current += 1 / 60;
    const time = clock.current;
    const { wave } = options();
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      ripples[i]!.age += 1;
      if (ripples[i]!.age > RIPPLE_STEPS) ripples.splice(i, 1);
    }
    for (const tower of towers) {
      const { column, row, rank } = tower;
      const swell =
        Math.sin((column * 0.9 + row * 0.35) * 0.72 - time * 1.05) * 0.62 +
        Math.sin((row * 0.85 - column * 0.3) * 0.66 + time * 0.62 + 1.3) * 0.38;
      const crest = (0.5 + swell / 2) ** 1.5;
      const calm = 0.1 + rank * 0.5;
      const moving = 0.07 + crest * (0.42 + rank * 0.6);
      const base = wave <= 1 ? calm + (moving - calm) * wave : moving * (0.5 + wave / 2);

      let wanted = 0;
      if (finger) {
        const away = (column - finger.column) ** 2 + (row - finger.row) ** 2;
        wanted = Math.exp(-away / 2.6) * 0.72;
      }
      for (const ripple of ripples) {
        const distance = Math.hypot(column - ripple.column, row - ripple.row);
        const ring = distance - ripple.age * 0.085;
        wanted += Math.exp(-ring * ring * 1.6) * 0.5 * (1 - ripple.age / RIPPLE_STEPS);
      }
      tower.lift += (wanted - tower.lift) * (wanted > tower.lift ? 0.13 : 0.055);
      const target = Math.min(1.5, base + tower.lift) * full;
      tower.z = settled ? tower.z + (target - tower.z) * 0.16 : target;
    }
    settled = true;
  };

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, rgba(mix(fog, [255, 190, 200], 0.16)));
  sky.addColorStop(1, rgba(mix(fog, [0, 0, 20], 0.18)));
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(w, h));
  glow.addColorStop(0, "rgba(255,222,190,.3)");
  glow.addColorStop(0.45, "rgba(255,214,190,.07)");
  glow.addColorStop(0.7, rgba(tone.ink, 0.06));
  glow.addColorStop(1, rgba(tone.ink, 0.3));
  const shadow = rgba(tone.ink, 0.34);
  const street = rgba(fog);
  const k = tilt / half;

  const wall = (side: Side, tower: Tower, x: number, y: number, run: number) => {
    const z = tower.z;
    const picture = tower.walls[side];
    const slope = side === "left" ? k : -k;
    // A hair wider than the wall, so no gap of background shows at the corner.
    const wide = run + 0.6;
    ctx.setTransform(dpr, slope * dpr, 0, dpr, x * dpr, (y - z) * dpr);
    const visible = Math.min(z + 1, reach);
    ctx.drawImage(
      picture,
      0,
      0,
      picture.width,
      (visible / reach) * picture.height,
      0,
      0,
      wide,
      visible,
    );
    const misty = Math.min(z, mistTop);
    const crop = (misty / mistTop) * mist.height;
    ctx.drawImage(mist, 0, mist.height - crop, 2, crop, 0, z - misty, wide, misty + 1);
  };

  const render = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    for (let index = 0; index < towers.length; index += 1) {
      const tower = towers[index]!;
      const { x, y, width, depth, z } = tower;
      const frontX = screenX(x + width, y + depth);
      const frontY = screenY(x + width, y + depth);
      if (frontY - z - (width + depth) * tilt > h) continue;

      wall("left", tower, frontX - width * half, frontY - width * tilt, width * half);
      wall("right", tower, frontX, frontY, depth * half);

      // From here on one unit is one plot, laid flat at roof height.
      ctx.setTransform(
        half * dpr,
        tilt * dpr,
        -half * dpr,
        tilt * dpr,
        originX * dpr,
        (originY - z) * dpr,
      );
      ctx.drawImage(tower.roofArt, x, y, width, depth);

      // The sun stands behind on the left, so taller towers up the row throw shade here.
      let shade = 0;
      const upwind = windward[index]!;
      for (let n = 0; n < upwind.length; n += 1) {
        const other = upwind[n];
        if (!other) continue;
        const gap = x - (other.x + other.width);
        shade = Math.max(shade, ((other.z - z) / full) * SHADOW_REACH - gap);
      }
      if (shade > 0) {
        ctx.fillStyle = shadow;
        ctx.fillRect(x, y, Math.min(shade, width), depth);
      }
      const veil = mistAt(z, mistTop) * 0.85;
      if (veil > 0.01) {
        ctx.globalAlpha = veil;
        ctx.fillStyle = street;
        ctx.fillRect(x, y, width, depth);
        ctx.globalAlpha = 1;
      }
      if (tower.roof >= 4) cabin(tower, veil, shade > width * 0.4);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  };

  /** Left wall, right wall and top of a stair house; mixed once for each of a few mist levels. */
  const cabinPaints = new Map<number, readonly [string, string, string]>();
  const cabinPaint = (index: number, veil: number, shaded: boolean) => {
    const level = Math.round(veil * VEILS);
    const key = (index * 2 + (shaded ? 1 : 0)) * (VEILS + 1) + level;
    let paints = cabinPaints.get(key);
    if (!paints) {
      const color = palette[index]!;
      const paint = shaded ? mix(color, tone.ink, 0.28) : color;
      const tint = (to: Rgb, amount: number) =>
        rgba(mix(mix(paint, to, amount), fog, level / VEILS));
      paints = [tint(tone.ink, 0.14), tint(tone.ink, 0.42), tint(WHITE, shaded ? 0.2 : 0.6)];
      cabinPaints.set(key, paints);
    }
    return paints;
  };

  /** The stair house on some roofs, a small box of its own. */
  const cabin = (tower: Tower, veil: number, shaded: boolean) => {
    const [left, right, top] = cabinPaint(tower.color, veil, shaded);
    const size = Math.min(tower.width, tower.depth);
    const wide = size * (tower.roof === 4 ? 0.34 : 0.46);
    const long = size * (tower.roof === 5 ? 0.3 : 0.4);
    const x = tower.x + tower.width * 0.2;
    const y = tower.y + tower.depth * 0.22;
    const tall = half * (tower.roof === 6 ? 0.42 : 0.24);
    const frontX = screenX(x + wide, y + long);
    const frontY = screenY(x + wide, y + long) - tower.z;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = left;
    ctx.beginPath();
    ctx.moveTo(frontX, frontY);
    ctx.lineTo(frontX - wide * half, frontY - wide * tilt);
    ctx.lineTo(frontX - wide * half, frontY - wide * tilt - tall);
    ctx.lineTo(frontX, frontY - tall);
    ctx.fill();
    ctx.fillStyle = right;
    ctx.beginPath();
    ctx.moveTo(frontX, frontY);
    ctx.lineTo(frontX + long * half, frontY - long * tilt);
    ctx.lineTo(frontX + long * half, frontY - long * tilt - tall);
    ctx.lineTo(frontX, frontY - tall);
    ctx.fill();
    ctx.fillStyle = top;
    ctx.beginPath();
    ctx.moveTo(frontX, frontY - tall);
    ctx.lineTo(frontX - wide * half, frontY - wide * tilt - tall);
    ctx.lineTo(frontX + (long - wide) * half, frontY - (long + wide) * tilt - tall);
    ctx.lineTo(frontX + long * half, frontY - long * tilt - tall);
    ctx.fill();
  };

  const stop = loop(step, { render });
  return () => {
    stop();
    events.abort();
  };
};

/** A pastel city seen from above, its towers growing and sinking in a slow wave. */
export function Skyscrapers({
  colors = DEFAULT_COLORS,
  background = DEFAULT_BACKGROUND,
  towerSize = 1,
  wave = 1,
  interactive = true,
  ...rest
}: SkyscrapersProps) {
  // Starts just before a crest reaches the middle of the box.
  const clock = useRef(-1.4);
  const options: CityOptions = {
    colors: colors.length > 0 ? colors : DEFAULT_COLORS,
    background,
    towerSize: toNumber(towerSize, 1, 0.5, 2),
    wave: toNumber(wave, 1, 0, 1.5),
    interactive: Boolean(interactive),
    clock,
  };
  return (
    <CanvasHost
      {...rest}
      setup={setupCity}
      options={options}
      resetKey={[options.towerSize, background, ...options.colors].join("|")}
      followsPointer={options.interactive}
      defaultHeight={360}
      label="A city of pastel towers rising and sinking in a wave"
    />
  );
}
