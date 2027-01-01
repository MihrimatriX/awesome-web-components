import type { RefObject } from "react";
import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, rand, TAU } from "../core/utils";
import { arrange, createGlass } from "./LiquidBowlGlass";
import { createColorReader, createPaint, css, mix, type Paint, WHITE } from "./LiquidBowlPaint";

export type LiquidBowlVariant = "bowls" | "tubes";

export interface FilledVessel {
  color: string;
  level: number;
}

export interface LiquidBowlOptions {
  variant: LiquidBowlVariant;
  vessels: readonly FilledVessel[];
  bubbles: number;
  glow: number;
  background: string;
  interactive: boolean;
  /** Receives a function that repaints the current frame, for prop changes while stopped. */
  repaint: RefObject<(() => void) | null>;
}

interface Bubble {
  /** -1 to 1 across the liquid at the bubble's height. */
  x: number;
  /** Height above the floor of the vessel, in vessel radii. */
  y: number;
  size: number;
  speed: number;
  phase: number;
}

interface Vessel {
  x: number;
  base: number;
  size: number;
  level: number;
  /** Height of the surface at each node and how fast it changes, in vessel radii. */
  heights: Float32Array;
  rates: Float32Array;
  tilt: number;
  tiltRate: number;
  push: number;
  bubbles: Bubble[];
  phase: number;
}

const NODES = 28;
const WAVE = 0.58;
export const setupLiquidBowl: CanvasSetup<LiquidBowlOptions> = ({
  ctx,
  host,
  width: w,
  height: h,
  dpr,
  density,
  options,
  pointer,
  loop,
}) => {
  const tubes = options().variant === "tubes";
  const count = options().vessels.length;
  const { radius: r, rows, tube, spots } = arrange(count, w, h, tubes);
  // Inside of the glass, and how flat the surface ellipse looks from this eye height.
  const inner = r * (tubes ? 0.91 : 0.935);
  const floor = tubes ? 0.16 * r : 0.065 * r;
  const flat = tubes ? 0.2 : 0.19;

  const readColor = createColorReader();
  const paints = new Map<string, Paint>();
  const paintFor = (color: string) => {
    let paint = paints.get(color);
    if (!paint) {
      // Dragging a colour picker asks for hundreds of colours; keep only recent ones.
      if (paints.size > 24) paints.clear();
      paint = createPaint(readColor(color));
      paints.set(color, paint);
    }
    return paint;
  };

  const makeBubble = (y: number): Bubble => ({
    x: rand(-0.8, 0.8),
    y,
    size: rand(0.012, 0.04) * (Math.random() < 0.15 ? 1.6 : 1),
    speed: rand(0.005, 0.013),
    phase: rand(0, TAU),
  });

  const vessels: Vessel[] = spots.map((spot, index) => ({
    ...spot,
    level: options().vessels[index]?.level ?? 0.5,
    heights: new Float32Array(NODES),
    rates: new Float32Array(NODES),
    tilt: 0,
    tiltRate: 0,
    push: 0,
    bubbles: [],
    phase: index * 2.1,
  }));

  /** Height of the resting surface above the table, in pixels. */
  const surfaceAt = (level: number) =>
    tubes ? floor + level * (tube * r - floor) * 0.94 : r * 0.96 - inner + level * inner * 2;
  /** Half the width of the glass at a height above the table. */
  const halfWidth = (height: number) =>
    tubes ? inner : Math.sqrt(Math.max(0, inner * inner - (height - r * 0.96) ** 2));

  const background = document.createElement("canvas");
  background.width = Math.max(1, Math.round(w * dpr));
  background.height = Math.max(1, Math.round(h * dpr));
  let backgroundColor = "";
  const drawBackground = (color: string) => {
    backgroundColor = color;
    const bg = background.getContext("2d");
    if (!bg) return;
    const tone = readColor(color);
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wall = bg.createRadialGradient(
      w / 2,
      h * 0.42,
      0,
      w / 2,
      h * 0.42,
      Math.max(w, h) * 0.75,
    );
    wall.addColorStop(0, css(mix(tone, [120, 130, 200], 0.16)));
    wall.addColorStop(1, css(mix(tone, [0, 0, 0], 0.45)));
    bg.fillStyle = wall;
    bg.fillRect(0, 0, w, h);

    for (let row = 0; row < rows; row += 1) {
      const columns = Math.ceil(count / rows);
      const first = row * columns;
      const base = Math.max(...spots.slice(first, first + columns).map((spot) => spot.base));
      const back = base - r * (rows > 1 ? 0.2 : tubes ? 0.5 : 0.95);
      const front = rows > 1 ? base + r * 0.26 : h;
      const top = bg.createLinearGradient(0, back, 0, front);
      top.addColorStop(0, css(mix(tone, [0, 0, 0], 0.3)));
      top.addColorStop(1, css(mix(tone, [110, 120, 190], rows > 1 ? 0.24 : 0.07)));
      bg.fillStyle = top;
      bg.fillRect(0, back, w, front - back);
      bg.fillStyle = css(mix(tone, WHITE, 0.3), 0.35);
      bg.fillRect(0, back, w, 1);
      if (rows > 1) {
        bg.fillStyle = css(mix(tone, WHITE, 0.4), 0.55);
        bg.fillRect(0, front, w, Math.max(1, r * 0.02));
        const under = bg.createLinearGradient(0, front, 0, front + r * 0.3);
        under.addColorStop(0, "rgb(0 0 0 / 0.5)");
        under.addColorStop(1, "rgb(0 0 0 / 0)");
        bg.fillStyle = under;
        bg.fillRect(0, front + r * 0.02, w, r * 0.3);
      }
    }
  };

  // Far vessels first.
  const order = spots.map((_, index) => index).sort((a, b) => spots[a]!.base - spots[b]!.base);

  let time = 0;
  let untouched = Number.POSITIVE_INFINITY;

  const nudge = (vessel: Vessel, force: number) => {
    vessel.push = clamp(vessel.push + force, -0.34, 0.34);
  };

  const stepVessel = (vessel: Vessel, filled: FilledVessel, bubbleAmount: number) => {
    const { heights, rates } = vessel;
    vessel.level += (filled.level - vessel.level) * 0.06;
    vessel.push *= 0.9;
    vessel.tiltRate += -vessel.tilt * 0.011 - vessel.tiltRate * 0.045 + vessel.push * 0.012;
    vessel.tilt += vessel.tiltRate;

    // A wave running between two walls. Speeding the glass up tips the water level at the
    // walls, and the slosh travels in from there.
    const slope = (vessel.push * 0.55 + vessel.tiltRate * 1.5) * 0.4;
    for (let i = 0; i < NODES; i += 1) {
      const here = heights[i]!;
      const before = i > 0 ? heights[i - 1]! : here + slope;
      const after = i < NODES - 1 ? heights[i + 1]! : here - slope;
      rates[i]! += (before + after - 2 * here) * WAVE;
    }
    let mean = 0;
    let previous = rates[0]!;
    for (let i = 0; i < NODES; i += 1) {
      const rate = rates[i]!;
      const after = i < NODES - 1 ? rates[i + 1]! : rate;
      // Short ripples die first, the slow slosh rocks on.
      rates[i] = (rate + (previous + after - 2 * rate) * 0.09) * 0.987;
      previous = rate;
      heights[i] = clamp(heights[i]! + rates[i]!, -0.62, 0.62);
      mean += heights[i]! / NODES;
    }
    for (let i = 0; i < NODES; i += 1) heights[i]! -= mean;

    const wanted = Math.round(bubbleAmount * 15 * (0.5 + density * 0.5) * (tubes ? 1.3 : 1));
    const depth = (surfaceAt(vessel.level) - surfaceAt(0)) / r;
    if (vessel.bubbles.length < wanted) {
      // The first ones are spread through the liquid, later ones start at the bottom.
      vessel.bubbles.push(makeBubble(time < 40 ? rand(0, Math.max(0, depth)) : 0));
    } else if (vessel.bubbles.length > wanted) vessel.bubbles.length = wanted;
    for (const bubble of vessel.bubbles) {
      bubble.phase += 0.07;
      bubble.y += bubble.speed * (1 + bubble.y * 0.3);
      bubble.x += Math.sin(bubble.phase) * 0.0025;
      if (bubble.y < depth - bubble.size * 0.4) continue;
      const node = clamp(Math.round(((bubble.x + 1) / 2) * (NODES - 1)), 0, NODES - 1);
      rates[node]! += bubble.size * 0.35;
      Object.assign(bubble, makeBubble(0));
    }
  };

  const step = () => {
    const { vessels: filled, bubbles, interactive } = options();
    time += 1;
    untouched += 1;
    // Left alone, someone bumps the table now and then.
    if ((!interactive || untouched > 240) && time % 170 === 24) {
      const way = Math.floor(time / 170) % 2 ? -1 : 1;
      vessels.forEach((vessel, index) => {
        nudge(vessel, way * (0.3 - (index % 3) * 0.045));
      });
    }
    vessels.forEach((vessel, index) => {
      stepVessel(vessel, filled[index] ?? { color: "#fff", level: 0.5 }, bubbles);
    });
  };

  const glassPath = (x: number, base: number, half: number, bottom: number) => {
    ctx.beginPath();
    if (tubes) {
      const lip = half * flat;
      ctx.moveTo(x - half, base - tube * r);
      ctx.lineTo(x - half, base - bottom - lip);
      ctx.ellipse(x, base - bottom - lip, half, lip * 1.15, 0, Math.PI, 0, true);
      ctx.lineTo(x + half, base - tube * r);
    } else ctx.arc(x, base - r * 0.96, half, 0, TAU);
  };

  const { drawBowlGlass, drawTubeGlass } = createGlass({
    ctx,
    r,
    tube,
    flat,
    tubePath: (x, base, half) => glassPath(x, base, half, 0),
  });

  const wavePoints = new Float32Array(NODES * 2);
  /** One edge of the surface: `side` 1 is the near edge of the ellipse, -1 the far one. */
  const waterline = (vessel: Vessel, x: number, y: number, half: number, side: 1 | -1) => {
    // In a bowl the glass is wider or narrower where a wave stands higher or lower.
    const resting = vessel.base - y;
    // A puddle cannot slosh as high as a full glass.
    const swing = r * Math.min(1, vessel.level * (tubes ? 6 : 3));
    const left = halfWidth(resting + vessel.heights[0]! * swing);
    const right = halfWidth(resting + vessel.heights[NODES - 1]! * swing);
    for (let i = 0; i < NODES; i += 1) {
      // Closer together at the ends, where the ellipse turns sharply.
      const angle = (i / (NODES - 1)) * Math.PI;
      const u = -Math.cos(angle);
      // 1 in the middle and 0 at the glass, where the far and the near edge meet.
      const open = Math.sin(angle);
      // The far edge follows a little behind, so the surface twists instead of moving as a board.
      const middle = (NODES - 1) / 2;
      const at = middle + u * middle * (side === 1 ? 1 : 1 - 0.14 * open);
      const node = Math.min(NODES - 2, Math.floor(at));
      const low = vessel.heights[node]!;
      const height = (low + (vessel.heights[node + 1]! - low) * (at - node)) * swing;
      const ripple = Math.sin(u * 5 + time * 0.06 + vessel.phase + side) * r * 0.007 * open;
      const level = tubes ? -vessel.tilt * u * half : 0;
      wavePoints[i * 2] = x + u * (u < 0 ? left : right) * 1.01;
      wavePoints[i * 2 + 1] =
        y -
        height * (side === 1 ? 1 : 1 - 0.28 * open) +
        ripple +
        level +
        side * half * flat * open;
    }
  };
  const traceWave = (reverse: boolean, join: boolean) => {
    const at = (i: number) => {
      const node = reverse ? NODES - 1 - i : i;
      return [wavePoints[node * 2]!, wavePoints[node * 2 + 1]!] as const;
    };
    const [startX, startY] = at(0);
    if (join) ctx.lineTo(startX, startY);
    else ctx.moveTo(startX, startY);
    for (let i = 1; i < NODES - 1; i += 1) {
      const [x, y] = at(i);
      const [nextX, nextY] = at(i + 1);
      ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    }
    const [endX, endY] = at(NODES - 1);
    ctx.lineTo(endX, endY);
  };

  const drawLight = (vessel: Vessel, paint: Paint, glow: number) => {
    const { x, base } = vessel;
    const fill = Math.min(1, vessel.level * 5) * (0.4 + vessel.level * 0.75);
    const top = surfaceAt(vessel.level);
    const shine = (alpha: number, half: number, from: number, to: number) => {
      ctx.globalAlpha = clamp(alpha * glow * fill, 0, 1);
      ctx.drawImage(paint.halo, x - half * r, base + from, half * 2 * r, to - from);
    };
    ctx.globalCompositeOperation = "lighter";
    const reach = tubes ? top * 0.5 + r * 2 : r * 3.3;
    shine(0.6, tubes ? 2.3 : 3.3, -top * 0.5 - reach, -top * 0.5 + reach);
    // On the table: a wide pool, a hot spot under the glass and a mirrored streak.
    shine(0.8, 2.1, -r * 0.45, r * 0.7);
    shine(0.8, 0.95, -r * 0.16, r * 0.34);
    shine(0.32, 0.8, -r * 0.5, r * 1.5);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  };

  const drawLiquid = (vessel: Vessel, x: number, base: number, paint: Paint, glow: number) => {
    if (vessel.level < 0.004) return;
    const height = surfaceAt(vessel.level);
    const y = base - height;
    const half = halfWidth(height);
    ctx.save();
    glassPath(x, base, inner, floor);
    ctx.clip();

    const bottom = base - (tubes ? floor : r * 0.96 - inner);
    const body = ctx.createLinearGradient(0, y - r * 0.1, 0, bottom);
    body.addColorStop(0, paint.light);
    body.addColorStop(0.16, paint.base);
    body.addColorStop(0.62, paint.deep);
    body.addColorStop(1, paint.base);
    waterline(vessel, x, y, half, 1);
    ctx.beginPath();
    traceWave(false, false);
    // Past the ends of the wave the clip follows the curve of the glass.
    ctx.lineTo(x + r, wavePoints[NODES * 2 - 1]!);
    ctx.lineTo(x + r, base + r);
    ctx.lineTo(x - r, base + r);
    ctx.lineTo(x - r, wavePoints[1]!);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.fill();

    // Darker towards the sides where the glass turns away, bright in the middle.
    let sides: CanvasGradient;
    if (tubes) {
      sides = ctx.createLinearGradient(x - inner, 0, x + inner, 0);
      sides.addColorStop(0, paint.dark);
      sides.addColorStop(0.24, paint.shadeless);
      sides.addColorStop(0.8, paint.shadeless);
      sides.addColorStop(1, paint.dark);
    } else {
      const middle = base - r * 0.96;
      sides = ctx.createRadialGradient(x, middle - r * 0.12, r * 0.3, x, middle, inner);
      sides.addColorStop(0, paint.shadeless);
      sides.addColorStop(0.55, css(paint.darkTone, 0.16));
      sides.addColorStop(1, paint.dark);
    }
    ctx.globalAlpha = tubes ? 0.6 : 0.78;
    ctx.fillStyle = sides;
    ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = clamp(0.3 + glow * 0.22, 0, 1);
    const core = Math.max(r * 0.5, height * (tubes ? 0.55 : 0.7));
    ctx.drawImage(paint.halo, x - inner * 0.95, bottom - core * 1.25, inner * 1.9, core * 1.7);
    ctx.globalCompositeOperation = "source-over";

    for (const bubble of vessel.bubbles) {
      const up = bubble.y * r + (base - bottom);
      if (up > height - bubble.size * r) continue;
      const size = bubble.size * r;
      const bubbleX = x + bubble.x * halfWidth(up) * 0.9;
      const bubbleY = base - up;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = paint.light;
      ctx.beginPath();
      ctx.arc(bubbleX, bubbleY, size, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(bubbleX - size * 0.3, bubbleY - size * 0.35, size * 0.32, 0, TAU);
      ctx.fill();
    }

    // The open surface between the near and the far edge.
    ctx.globalAlpha = 1;
    ctx.beginPath();
    traceWave(false, false);
    waterline(vessel, x, y, half, -1);
    traceWave(true, true);
    ctx.closePath();
    const sheet = ctx.createLinearGradient(x - half, 0, x + half, 0);
    sheet.addColorStop(0, paint.base);
    sheet.addColorStop(0.3, paint.pale);
    sheet.addColorStop(0.62, paint.light);
    sheet.addColorStop(1, paint.base);
    ctx.fillStyle = sheet;
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = paint.pale;
    ctx.lineWidth = Math.max(0.75, r * 0.012);
    ctx.stroke();
    waterline(vessel, x, y, half, 1);
    ctx.beginPath();
    traceWave(false, false);
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(0.9, r * 0.014);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  const render = () => {
    const { vessels: filled, glow, background: color } = options();
    if (color !== backgroundColor) drawBackground(color);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(background, 0, 0, w, h);
    const painted = vessels.map((_, index) => paintFor(filled[index]?.color ?? "#fff"));
    for (const index of order) {
      const vessel = vessels[index]!;
      const paint = painted[index]!;
      // A glass rocks on the edge of its foot, whichever side it leans to.
      const edge = tubes ? vessel.x + Math.sign(vessel.tilt) * r * 0.8 : vessel.x;
      ctx.save();
      ctx.translate(edge, vessel.base);
      ctx.scale(vessel.size, vessel.size);
      if (tubes) ctx.rotate(vessel.tilt * 0.34);
      ctx.translate(-edge, -vessel.base);
      drawLight(vessel, paint, glow);
      if (tubes) {
        drawTubeGlass(vessel.x, vessel.base, paint, false);
        drawLiquid(vessel, vessel.x, vessel.base, paint, glow);
        drawTubeGlass(vessel.x, vessel.base, paint, true);
      } else {
        const x = vessel.x + vessel.tilt * r * 0.45;
        drawBowlGlass(vessel.tilt, x, vessel.base, paint, false);
        drawLiquid(vessel, x, vessel.base, paint, glow);
        drawBowlGlass(vessel.tilt, x, vessel.base, paint, true);
      }
      ctx.restore();
    }
  };

  let lastX = 0;
  let lastTime = 0;
  const onMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    const { x, y } = pointer(event);
    const elapsed = event.timeStamp - lastTime;
    if (elapsed < 8) return;
    if (elapsed < 120) {
      const speed = (x - lastX) / elapsed;
      for (const vessel of vessels) {
        const middle = vessel.base - (tubes ? tube * 0.5 : 1) * r;
        const near = 1 / (1 + ((x - vessel.x) ** 2 + ((y - middle) * 0.6) ** 2) / (r * 1.7) ** 2);
        nudge(vessel, clamp(speed * 0.05, -0.14, 0.14) * near * near);
      }
      if (Math.abs(speed) > 0.1) untouched = 0;
    }
    lastX = x;
    lastTime = event.timeStamp;
  };
  const onDown = (event: PointerEvent) => {
    if (!options().interactive) return;
    const { x, y } = pointer(event);
    untouched = 0;
    for (const vessel of vessels) {
      const u = (x - vessel.x) / inner;
      if (Math.abs(u) > 1.05 || y > vessel.base + r * 0.2) continue;
      if (y < vessel.base - (tubes ? tube + 0.3 : 2.1) * r) continue;
      // Like a drop falling in: a dent that runs out to the walls and back.
      const centre = ((clamp(u, -1, 1) + 1) / 2) * (NODES - 1);
      for (let i = 0; i < NODES; i += 1) {
        vessel.rates[i]! -= 0.085 * Math.exp(-(((i - centre) / 2.4) ** 2));
      }
    }
  };

  const events = new AbortController();
  const listen = { signal: events.signal, passive: true };
  host.addEventListener("pointermove", onMove, listen);
  host.addEventListener("pointerdown", onDown, listen);
  const { repaint } = options();
  repaint.current = () => {
    vessels.forEach((vessel, index) => {
      vessel.level = options().vessels[index]?.level ?? vessel.level;
    });
    render();
  };
  const stop = loop(step, { render, warmup: 52 });

  return () => {
    stop();
    events.abort();
    repaint.current = null;
  };
};
