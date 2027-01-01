import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, seededRandom, TAU } from "../core/utils";

export interface RibbonTextOptions {
  lines: readonly string[];
  colors: readonly string[];
  /** Undefined: light or dark ink, whichever reads better on each stripe. */
  textColor: string | undefined;
  background: string;
  wind: number;
  /** Lives outside the scene, so a rebuild (resize, new colour) goes on where it was. */
  clock: { time: number };
}

/** Points along the cloth where its shape is solved; the picture is stretched between them. */
const NODES = 96;
/** Clear pixels above and below the painted cloth: its slanted hems blend into them. */
const PAD = 2;
const LIGHT_INK = "#fffaf0";
const DARK_INK = "#1f2440";
const FONT =
  '"Arial Black", "Segoe UI Black", "Avenir Next", "Helvetica Neue", Roboto, system-ui, sans-serif';

const SOFTEN = [
  [0, 0],
  [-0.9, 0.3],
  [0.9, -0.3],
  [0.3, 0.9],
  [-0.3, -0.9],
] as const;

/** Keeps combining accents on their letter. */
const splitLetters = (line: string): string[] => line.match(/\P{M}\p{M}*/gu) ?? [];

function newCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return { canvas, ctx: canvas.getContext("2d") };
}

/** The colour as given, or the fallback where the browser cannot read it. */
const readColor = (color: string | undefined, fallback: string): string =>
  color && CSS.supports("color", color) ? color : fallback;

/** Perceived brightness (0-1) of any CSS colour, read back from a painted pixel. */
function brightness(color: string): number {
  const { ctx } = newCanvas(1, 1);
  if (!ctx) return 1;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return (r * 0.299 + g * 0.587 + b * 0.114) / 255;
}

/** The flat cloth: coloured stripes, letters on a grid, weave and stitched hems. */
function paintCloth(width: number, height: number, options: RibbonTextOptions): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas(width, height + PAD * 2);
  if (!ctx) return canvas;
  ctx.translate(0, PAD);
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  const rows = options.lines.map(splitLetters);
  const columns = Math.max(4, ...rows.map((row) => row.length));
  const rowHeight = height / rows.length;
  const margin = Math.min(width * 0.035, rowHeight * 0.4);
  const cell = (width - margin * 2) / columns;
  const size = Math.min(rowHeight * 0.78, cell * 1.16);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `900 ${size.toFixed(2)}px ${FONT}`;
  // Centre capitals optically: half their height below the middle of the stripe.
  const capital = ctx.measureText("H").actualBoundingBoxAscent || size * 0.72;
  for (const [index, row] of rows.entries()) {
    const color = readColor(options.colors[index % options.colors.length], "#fff3dc");
    const top = Math.round(index * rowHeight);
    ctx.fillStyle = color;
    ctx.fillRect(0, top, width, Math.ceil(rowHeight) + 1);
    const ink = brightness(color) > 0.6 ? DARK_INK : LIGHT_INK;
    ctx.fillStyle = readColor(options.textColor, ink);
    const start = margin + ((columns - row.length) / 2 + 0.5) * cell;
    for (const [column, char] of row.entries()) {
      ctx.fillText(
        char,
        start + column * cell,
        (index + 0.5) * rowHeight + capital / 2,
        cell * 0.98,
      );
    }
  }

  const thread = Math.max(1, height / 260);
  ctx.fillStyle = "rgba(20, 20, 50, 0.045)";
  for (let y = 0; y < height; y += thread * 2) ctx.fillRect(0, y, width, thread);
  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  for (let x = 0; x < width; x += thread * 2) ctx.fillRect(x, 0, thread, height);

  const hem = rowHeight * 0.085;
  ctx.fillStyle = "rgba(20, 20, 50, 0.1)";
  ctx.fillRect(0, 0, width, hem);
  ctx.fillRect(0, height - hem, width, hem);
  ctx.fillRect(width - hem * 1.6, 0, hem * 1.6, height);
  return canvas;
}

/** Sky, lighter towards the horizon, with a few soft clouds. */
function paintSky(width: number, height: number, color: string): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas(width, height);
  if (!ctx) return canvas;
  ctx.fillStyle = readColor(color, "#a9d8f0");
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createLinearGradient(0, 0, 0, height);
  glow.addColorStop(0, "rgba(255, 255, 255, 0)");
  glow.addColorStop(1, "rgba(255, 250, 238, 0.78)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const random = seededRandom(11);
  const unit = Math.min(width, height * 1.6);
  for (const [cx, cy, size] of [
    [0.8, 0.16, 0.17],
    [0.3, 0.9, 0.24],
    [0.98, 0.78, 0.2],
  ] as const) {
    for (let i = 0; i < 9; i += 1) {
      const across = (i / 8) * 2 - 1;
      const radius = unit * size * (0.5 - Math.abs(across) * 0.26) * (0.75 + random() * 0.5);
      const x = width * cx + across * unit * size;
      const y = height * cy - radius * 0.35;
      const puff = ctx.createRadialGradient(x, y, 0, x, y, radius);
      puff.addColorStop(0, "rgba(255, 255, 255, 0.5)");
      puff.addColorStop(0.5, "rgba(255, 255, 255, 0.26)");
      puff.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = puff;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  }
  return canvas;
}

/**
 * The cloth is solved along its length only. Each narrow column of the flat picture is then
 * sheared and stretched into place, which keeps 60 frames a second without a 3D mesh.
 */
export const setupRibbon: CanvasSetup<RibbonTextOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  options,
  pointer,
}) => {
  const { lines, wind, clock } = options();
  const columns = Math.max(4, ...lines.map((line) => splitLetters(line).length));
  const tallest = h * 0.62;
  // In a very wide box the letters would drift too far apart to be read as words.
  const snug = (columns + 0.7) * (tallest / lines.length) * 1.22;
  const clothWidth = Math.min(w * 0.84, Math.max(snug, tallest * 1.15), h * 2.9);
  const cell = clothWidth / (columns + 0.7);
  const clothHeight = Math.min(tallest, lines.length * cell * 1.75);
  const left = (w - clothWidth) / 2 + Math.min(w * 0.012, 8);
  const top = (h - clothHeight) / 2;
  const swell = Math.min(clothHeight * 0.2, clothWidth * 0.09, h * 0.115) * wind;
  /** Free space above and below the hanging cloth. */
  const room = Math.max(4, top - 5);

  const weave = Math.max(1, Math.round(clothHeight * dpr));
  const cloth = paintCloth(clothWidth * dpr, weave, options());
  const sky = paintSky(canvas.width, canvas.height, options().background);
  const shadow = newCanvas(w / 14, h / 14);

  /** Screen position and slope of the top and bottom hem at every node. */
  const xs = new Float32Array(NODES + 1);
  const tops = new Float32Array(NODES + 1);
  const bottoms = new Float32Array(NODES + 1);
  const topSlopes = new Float32Array(NODES + 1);
  const bottomSlopes = new Float32Array(NODES + 1);
  /** The pointer plucks the cloth like a string; the ripple then runs along it. */
  const pluck = new Float32Array(NODES + 1);
  const pluckSpeed = new Float32Array(NODES + 1);

  let gust = 0;
  let gustAt = 0.5;
  let hand: { x: number; y: number } | null = null;

  const wave = (u: number, v: number) => {
    const t = clock.time * 0.055;
    const phase = u * TAU * 1.3 + v * 0.75;
    const breeze = 0.86 + 0.2 * Math.sin(t * 0.23 + 0.6);
    const hold = Math.min(1, 0.05 + u * 1.5) * (0.72 + u * 0.42);
    const blown = 1 + gust * 0.45 * clamp((u - gustAt) * 4 + 0.9, 0, 1);
    return (
      swell *
      hold *
      breeze *
      blown *
      (Math.sin(phase - t) * 0.78 +
        Math.sin(phase * 2.1 - t * 1.55 + 1.2) * 0.26 +
        Math.sin(phase * 0.45 - t * 0.5) * 0.3)
    );
  };

  /** Gusts and strong wind slow down near the edge of the box instead of leaving it. */
  const keepInside = (lift: number) => {
    const far = Math.abs(lift) / room;
    if (far < 0.6) return lift;
    return Math.sign(lift) * room * (0.6 + 0.4 * Math.tanh((far - 0.6) / 0.4));
  };

  const solve = () => {
    const length = clothWidth / NODES;
    for (let i = 0; i <= NODES; i += 1) {
      const u = i / NODES;
      const lift = pluck[i]! * Math.min(1, u * 5);
      tops[i] = top + keepInside(wave(u, 0) + lift);
      bottoms[i] = top + clothHeight + keepInside(wave(u, 1) + lift * 0.9);
    }
    xs[0] = left;
    for (let i = 0; i <= NODES; i += 1) {
      const a = Math.max(0, i - 1);
      const b = Math.min(NODES, i + 1);
      const run = (b - a) * length;
      const topSlope = (tops[b]! - tops[a]!) / run;
      const bottomSlope = (bottoms[b]! - bottoms[a]!) / run;
      topSlopes[i] = topSlope;
      bottomSlopes[i] = bottomSlope;
      // Cloth does not stretch: where it turns away it takes less room on screen.
      const tilt = (topSlope + bottomSlope) / 2;
      if (i < NODES) xs[i + 1] = xs[i]! + length / Math.sqrt(1 + tilt * tilt * 0.9);
    }
  };

  const step = () => {
    clock.time += 1 + gust * 0.9;
    gust += ((hand ? 1 : 0) - gust) * (hand ? 0.05 : 0.018);
    for (let i = 1; i <= NODES; i += 1) {
      const before = pluck[i - 1]!;
      const after = i < NODES ? pluck[i + 1]! : before;
      pluckSpeed[i] = (pluckSpeed[i]! + (before + after - pluck[i]! * 2) * 0.32) * 0.985;
      pluckSpeed[i] = pluckSpeed[i]! - pluck[i]! * 0.0025;
    }
    for (let i = 1; i <= NODES; i += 1) pluck[i] = pluck[i]! + pluckSpeed[i]!;
  };

  const paintShadow = () => {
    const soft = shadow.ctx;
    if (!soft) return;
    const sx = shadow.canvas.width / w;
    const sy = shadow.canvas.height / h;
    soft.clearRect(0, 0, shadow.canvas.width, shadow.canvas.height);
    soft.fillStyle = "rgb(45, 60, 100)";
    soft.beginPath();
    for (let i = 0; i <= NODES; i += 4) soft.lineTo((xs[i]! + 10) * sx, tops[i]! * sy);
    for (let i = NODES; i >= 0; i -= 4) soft.lineTo((xs[i]! + 10) * sx, bottoms[i]! * sy);
    soft.fill();
    // Enlarging a tiny picture blurs it for free; the shifted copies hide its pixels.
    ctx.globalAlpha = 0.085;
    for (const [dx, dy] of SOFTEN) {
      ctx.drawImage(shadow.canvas, dx * 11, h * 0.075 + dy * 11, w, h);
    }
    ctx.globalAlpha = 1;
  };

  const paintPole = () => {
    const thick = clamp(Math.min(w, h) * 0.02, 4, 11);
    const x = left - thick * 0.9;
    const head = top - clothHeight * 0.14 - thick * 2;
    const metal = ctx.createLinearGradient(x - thick / 2, 0, x + thick / 2, 0);
    metal.addColorStop(0, "#fdfdff");
    metal.addColorStop(0.35, "#d5d9e6");
    metal.addColorStop(1, "#7b829e");
    ctx.fillStyle = metal;
    ctx.fillRect(x - thick / 2, head, thick, h - head);
    ctx.beginPath();
    ctx.arc(x, head, thick * 1.05, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#59607f";
    for (const y of [tops[0]! + thick * 1.4, bottoms[0]! - thick * 1.4]) {
      ctx.fillRect(x - thick * 0.72, y - thick * 0.35, thick * 1.75, thick * 0.7);
    }
  };

  const render = () => {
    solve();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(sky, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintShadow();
    paintPole();

    const begin = Math.round(xs[0]! * dpr);
    const end = xs[NODES]! * dpr;
    const slice = Math.max(2, Math.round(1.6 * dpr));
    const rowHeight = weave / lines.length;
    let node = 0;
    for (let x = begin; x < end; x += slice) {
      const wide = Math.min(slice, end - x);
      const middle = (x + wide / 2) / dpr;
      while (node < NODES - 1 && xs[node + 1]! < middle) node += 1;
      const span = xs[node + 1]! - xs[node]!;
      const at = clamp((x / dpr - xs[node]!) / span, -1, 2);
      const mix = (values: Float32Array) =>
        values[node]! + (values[node + 1]! - values[node]!) * at;
      const y = mix(tops) * dpr;
      const tall = mix(bottoms) * dpr - y;
      const slope = mix(topSlopes);
      const endSlope = mix(bottomSlopes);
      // A shear along the hems, as steep as they are on screen, lets the columns join smoothly.
      const rise = tops[node + 1]! + bottoms[node + 1]! - tops[node]! - bottoms[node]!;
      ctx.setTransform(1, rise / 2 / span, 0, tall / weave, x, y);
      const perNode = cloth.width / NODES;
      const from = clamp((node + at) * perNode, 0, cloth.width - 1);
      const take = Math.min((wide / dpr / span) * perNode, cloth.width - from);
      ctx.globalAlpha = 1;
      ctx.drawImage(cloth, from, 0, take, cloth.height, 0, -PAD, wide, cloth.height);

      // One shade per stripe: the small steps between them fall on the colour edges.
      for (let row = 0; row < lines.length; row += 1) {
        const tilt = slope + (endSlope - slope) * ((row + 0.5) / lines.length);
        const shade = clamp(tilt * 0.62 + 0.03, -0.42, 0.46);
        if (Math.abs(shade) < 0.012) continue;
        ctx.globalAlpha = Math.abs(shade);
        ctx.fillStyle = shade > 0 ? "#141a45" : "#ffffff";
        const from = Math.round(row * rowHeight);
        ctx.fillRect(0, from, wide, Math.round((row + 1) * rowHeight) - from);
      }
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const push = (x: number, y: number, force: number) => {
    const u = (x - left) / clothWidth;
    gustAt += (clamp(u, 0, 1) - gustAt) * 0.2;
    if (y < top - clothHeight * 0.4 || y > top + clothHeight * 1.4) return;
    const limit = swell * 0.09 + 0.6;
    for (let i = 1; i <= NODES; i += 1) {
      const near = Math.exp(-(((i / NODES - u) / 0.07) ** 2));
      pluckSpeed[i] = clamp(pluckSpeed[i]! + clamp(force, -limit, limit) * near, -limit, limit);
    }
  };
  const onMove = (event: PointerEvent) => {
    const spot = pointer(event);
    if (!hand) gustAt = clamp((spot.x - left) / clothWidth, 0, 1);
    push(spot.x, spot.y, hand ? (spot.y - hand.y) * 0.09 + Math.abs(spot.x - hand.x) * 0.02 : 0);
    hand = spot;
  };
  const onDown = (event: PointerEvent) => {
    const spot = pointer(event);
    gustAt = clamp((spot.x - left) / clothWidth, 0, 1);
    gust = Math.max(gust, 0.7);
    push(spot.x, spot.y, -swell);
    hand = spot;
  };
  const onLeave = () => {
    hand = null;
  };

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerdown", onDown, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("pointercancel", onLeave, { signal });

  const stop = loop(step, { render, warmup: 0 });
  return () => {
    stop();
    events.abort();
  };
};
