import { clamp, rand, seededRandom, TAU } from "../core/utils";

export type Rgb = readonly [number, number, number];

export const WHITE: Rgb = [255, 255, 255];

export function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: width === 1 });
  return { canvas, ctx: ctx as CanvasRenderingContext2D };
}

/** Any CSS colour as RGB, painted and read back; an invalid one gives the fallback. */
export function parseColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1, 1);
  ctx.fillStyle = fallback;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export const rgba = ([r, g, b]: Rgb, alpha: number) => `rgba(${r},${g},${b},${alpha})`;

export const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  Math.round(from[0] + (to[0] - from[0]) * amount),
  Math.round(from[1] + (to[1] - from[1]) * amount),
  Math.round(from[2] + (to[2] - from[2]) * amount),
];

/** Smooth noise that repeats every `cells` steps sideways, so a cloud layer can scroll forever. */
function tilingNoise(seed: number, cells: number) {
  const random = seededRandom(seed);
  const grid = Array.from({ length: cells * cells }, random);
  const at = (x: number, y: number) =>
    grid[(((y % cells) + cells) % cells) * cells + (((x % cells) + cells) % cells)]!;
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = ease(x - ix);
    const fy = ease(y - iy);
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx;
    const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx;
    return top + (bottom - top) * fy;
  };
}

export interface CloudLayer {
  /** As it looks at night. */
  dark: HTMLCanvasElement;
  /** As it looks with lightning inside it. */
  lit: HTMLCanvasElement;
}

const CLOUD_W = 384;
const CLOUD_H = 160;

/**
 * One deck of cloud, as a picture that tiles sideways. Each pixel is shaded by comparing
 * the density with the density a little below it: undersides catch the light of the storm.
 */
export function cloudLayer(seed: number, night: Rgb, bright: Rgb, cover: number): CloudLayer {
  const octaves = [4, 8, 16, 32].map((cells, i) => ({
    cells,
    gain: 0.5 ** i,
    noise: tilingNoise(seed + i * 11, cells),
  }));
  const field = (px: number, py: number) => {
    let sum = 0;
    for (const { cells, gain, noise } of octaves) {
      const value = noise((px / CLOUD_W) * cells, (py / CLOUD_H) * cells * 0.42);
      // Folded noise gives the rounded, cauliflower tops of storm clouds.
      sum += (1 - Math.abs(value * 2 - 1)) * gain;
    }
    return sum / 1.875;
  };

  const density = new Float32Array(CLOUD_W * CLOUD_H);
  for (let y = 0; y < CLOUD_H; y += 1) {
    for (let x = 0; x < CLOUD_W; x += 1) density[y * CLOUD_W + x] = field(x, y);
  }

  const dark = surface(CLOUD_W, CLOUD_H);
  const lit = surface(CLOUD_W, CLOUD_H);
  const darkImage = dark.ctx.createImageData(CLOUD_W, CLOUD_H);
  const litImage = lit.ctx.createImageData(CLOUD_W, CLOUD_H);
  for (let y = 0; y < CLOUD_H; y += 1) {
    for (let x = 0; x < CLOUD_W; x += 1) {
      const here = density[y * CLOUD_W + x]!;
      const low = Math.min(CLOUD_H - 1, y + 4);
      const below = density[low * CLOUD_W + ((x + 6) % CLOUD_W)]!;
      const relief = clamp(0.5 + (here - below) * 3, 0, 1);
      const depth = y / CLOUD_H;
      // Solid at the top, torn to shreds at the bottom.
      const fray = clamp((1 - depth) * 3.2, 0, 1);
      const solid =
        clamp((here - (depth ** 1.7 * 0.86 - cover)) * 4.2, 0, 1) * fray * fray * (3 - 2 * fray);
      const shade = clamp(0.18 + relief * 0.82, 0, 1);
      const offset = (y * CLOUD_W + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        darkImage.data[offset + channel] = night[channel]! * (0.42 + shade * 0.95);
        litImage.data[offset + channel] = bright[channel]! * (0.16 + shade ** 1.5 * 0.9);
      }
      darkImage.data[offset + 3] = solid * 255;
      litImage.data[offset + 3] = solid * (0.35 + shade * 0.65) * 255;
    }
  }
  dark.ctx.putImageData(darkImage, 0, 0);
  lit.ctx.putImageData(litImage, 0, 0);
  return { dark: dark.canvas, lit: lit.canvas };
}

/** The lit cloud in the colour of the lightning; its shading stays. */
export function tinted(picture: HTMLCanvasElement, color: Rgb): HTMLCanvasElement {
  const { canvas, ctx } = surface(picture.width, picture.height);
  ctx.drawImage(picture, 0, 0);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = rgba(mix(color, WHITE, 0.1), 1);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(picture, 0, 0);
  return canvas;
}

export interface Landscape {
  dark: HTMLCanvasElement;
  lit: HTMLCanvasElement;
  /** Lamp of the lighthouse, in box pixels. */
  lamp: { x: number; y: number };
  /** Ground height of the cliffs at a column, or the box height where there is only sea. */
  ground: (x: number) => number;
  /** Columns where the sea meets the rocks. */
  surf: readonly number[];
}

/** Headlands, the cliff and its lighthouse, drawn once as they look in the dark and once lit up. */
export function landscape(w: number, h: number, horizon: number, dpr: number): Landscape {
  const unit = Math.min(h, w * 1.1);
  const random = seededRandom(23);
  const jag = Array.from({ length: 64 }, () => random() - 0.5);
  const rough = (x: number, step: number) => {
    const at = x / step;
    const i = Math.floor(at);
    const t = at - i;
    const a = jag[((i % 64) + 64) % 64]!;
    const b = jag[(((i + 1) % 64) + 64) % 64]!;
    return a + (b - a) * t;
  };
  const jitter = (x: number) =>
    rough(x, unit * 0.06) * unit * 0.045 + rough(x + 97, unit * 0.018) * unit * 0.02;

  const cliffLeft = w - clamp(unit * 0.62, w * 0.2, w * 0.5);
  const cliffTop = horizon - unit * 0.1;
  const towerX = cliffLeft + (w - cliffLeft) * 0.46;
  const cliff = (x: number) => {
    const t = (x - cliffLeft) / (w - cliffLeft);
    if (t < 0) return h + 2;
    const climb = 1 - (1 - clamp(t / 0.34, 0, 1)) ** 2.6;
    const rise = (h * 1.02 - cliffTop) * climb;
    return h * 1.02 - rise + jitter(x) * (0.4 + climb * 0.4) - Math.max(0, t - 0.4) * unit * 0.07;
  };
  const rockRight = clamp(unit * 0.5, w * 0.14, w * 0.36);
  const rocks = (x: number) => {
    const t = x / rockRight;
    if (t > 1) return h + 2;
    return h - (1 - t ** 1.6) * unit * 0.12 + jitter(x) * 1.15 * (1 - t * 0.5);
  };
  const headland = (x: number) => {
    const t = clamp(x / (w * 0.42), 0, 1);
    return horizon - (1 - t) ** 1.4 * unit * 0.1 - jitter(x * 0.7 + 300) * 0.5 * (1 - t);
  };

  const towerBase = cliff(towerX) + unit * 0.012;
  const towerHeight = unit * 0.235;
  const half = unit * 0.026;
  const lampY = towerBase - towerHeight - unit * 0.019;

  const paint = (bright: boolean) => {
    const { canvas, ctx } = surface(w * dpr, h * dpr);
    ctx.scale(dpr, dpr);
    const shape = (top: (x: number) => number, from: number, to: number) => {
      ctx.beginPath();
      ctx.moveTo(from, h + 4);
      for (let x = from; x <= to + 2; x += 2) ctx.lineTo(x, top(x));
      ctx.lineTo(to + 2, h + 4);
      ctx.closePath();
    };
    const fill = (y0: number, y1: number, top: string, bottom: string) => {
      const paintFill = ctx.createLinearGradient(0, y0, 0, y1);
      paintFill.addColorStop(0, top);
      paintFill.addColorStop(1, bottom);
      ctx.fillStyle = paintFill;
      ctx.fill();
    };

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, horizon);
    ctx.clip();
    shape(headland, 0, w * 0.42);
    fill(
      horizon - unit * 0.12,
      horizon,
      bright ? "#5d7296" : "#141b2c",
      bright ? "#8297b8" : "#1a2336",
    );
    ctx.restore();

    const top = bright ? "#43536f" : "#161e2f";
    const bottom = bright ? "#161e2e" : "#060911";
    shape(cliff, cliffLeft, w);
    fill(cliffTop - unit * 0.06, h, top, bottom);
    shape(rocks, 0, rockRight);
    fill(h - unit * 0.14, h, top, bottom);

    // Facets: short strokes down the rock face, brighter where lightning would catch them.
    const facets = seededRandom(5);
    ctx.lineWidth = Math.max(0.6, unit * 0.0024);
    for (let i = 0; i < 210; i += 1) {
      const onCliff = i % 4 !== 0;
      const x = onCliff
        ? cliffLeft + facets() ** 1.15 * (w - cliffLeft)
        : facets() * rockRight * 0.94;
      const y0 = (onCliff ? cliff(x) : rocks(x)) + unit * (0.006 + facets() * 0.16);
      const length = unit * (0.012 + facets() * 0.035);
      ctx.strokeStyle = bright
        ? `rgba(170,195,235,${0.08 + facets() * 0.26})`
        : `rgba(90,115,160,${0.05 + facets() * 0.15})`;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x - length * (0.2 + facets() * 0.5), y0 + length);
      ctx.stroke();
    }
    // Wet grass along the top of the cliff.
    ctx.strokeStyle = bright ? "#8fa7c8" : "#1b2536";
    ctx.lineWidth = Math.max(0.7, unit * 0.0026);
    ctx.beginPath();
    for (let x = cliffLeft + unit * 0.05; x < w; x += unit * 0.0075) {
      const y = cliff(x);
      ctx.moveTo(x, y + 1);
      ctx.lineTo(x + unit * (0.004 + facets() * 0.008), y - unit * (0.004 + facets() * 0.011));
    }
    ctx.stroke();

    const side = (left: string, middle: string, right: string) => {
      const body = ctx.createLinearGradient(towerX - half, 0, towerX + half, 0);
      body.addColorStop(0, left);
      body.addColorStop(0.35, middle);
      body.addColorStop(1, right);
      return body;
    };
    const pale = bright
      ? side("#f1f6ff", "#c9d6ec", "#57678a")
      : side("#3a4762", "#2a354c", "#111826");
    const red = bright
      ? side("#d9838a", "#a9515e", "#4a2536")
      : side("#3f2634", "#2e1b28", "#150d16");

    // The keeper's cottage.
    const houseX = towerX + half * 1.5;
    const houseW = unit * 0.115;
    const houseH = unit * 0.045;
    const houseY = towerBase + unit * 0.004;
    ctx.fillStyle = bright ? "#90a1bf" : "#1a2335";
    ctx.fillRect(houseX, houseY - houseH, houseW, houseH + unit * 0.03);
    ctx.fillStyle = bright ? "#1f2940" : "#0c111c";
    ctx.beginPath();
    ctx.moveTo(houseX - unit * 0.008, houseY - houseH);
    ctx.lineTo(houseX + unit * 0.016, houseY - houseH - unit * 0.032);
    ctx.lineTo(houseX + houseW - unit * 0.016, houseY - houseH - unit * 0.032);
    ctx.lineTo(houseX + houseW + unit * 0.008, houseY - houseH);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(houseX + houseW * 0.68, houseY - houseH - unit * 0.046, unit * 0.013, unit * 0.03);
    if (bright) {
      // Wet slates catch the flash along the ridge, which lifts the roof off the sky.
      ctx.fillStyle = "#a9bbda";
      ctx.fillRect(
        houseX + unit * 0.016,
        houseY - houseH - unit * 0.033,
        houseW - unit * 0.032,
        Math.max(0.8, unit * 0.0032),
      );
    }
    ctx.fillStyle = "#ffc873";
    for (const at of [0.2, 0.55]) {
      ctx.fillRect(houseX + houseW * at, houseY - houseH * 0.72, unit * 0.016, unit * 0.018);
    }

    const width = (t: number) => half * (1 - t * 0.34);
    for (let band = 0; band < 5; band += 1) {
      const t0 = band / 5;
      const t1 = (band + 1) / 5;
      const y0 = towerBase - towerHeight * t0;
      const y1 = towerBase - towerHeight * t1;
      ctx.fillStyle = band % 2 === 0 ? pale : red;
      ctx.beginPath();
      ctx.moveTo(towerX - width(t0), y0 + (band === 0 ? unit * 0.02 : 0.5));
      ctx.lineTo(towerX + width(t0), y0 + (band === 0 ? unit * 0.02 : 0.5));
      ctx.lineTo(towerX + width(t1), y1);
      ctx.lineTo(towerX - width(t1), y1);
      ctx.closePath();
      ctx.fill();
    }
    const gallery = towerBase - towerHeight;
    ctx.fillStyle = bright ? "#55627f" : "#0e1420";
    ctx.fillRect(towerX - half * 0.98, gallery - unit * 0.005, half * 1.96, unit * 0.008);
    ctx.fillRect(towerX - half * 0.55, gallery - unit * 0.034, half * 1.1, unit * 0.03);
    ctx.fillStyle = "#ffe2a6";
    ctx.fillRect(towerX - half * 0.42, gallery - unit * 0.031, half * 0.84, unit * 0.024);
    ctx.fillStyle = bright ? "#8d4350" : "#22141f";
    ctx.beginPath();
    ctx.moveTo(towerX - half * 0.74, gallery - unit * 0.033);
    ctx.quadraticCurveTo(
      towerX,
      gallery - unit * 0.068,
      towerX + half * 0.74,
      gallery - unit * 0.033,
    );
    ctx.closePath();
    ctx.fill();
    return canvas;
  };

  return {
    dark: paint(false),
    lit: paint(true),
    lamp: { x: towerX, y: lampY },
    ground: (x) => Math.min(cliff(x), rocks(x), h + 2),
    surf: [cliffLeft - unit * 0.02, rockRight],
  };
}

export interface Bolt {
  picture: HTMLCanvasElement;
  /** Where it leaves the clouds and where it hits. */
  x: number;
  hitX: number;
  hitY: number;
}

interface Branch {
  points: number[];
  width: number;
}

/** A jagged path between two points: halves are displaced again and again, ever less. */
function crooked(x0: number, y0: number, x1: number, y1: number, sway: number): number[] {
  let points = [x0, y0, x1, y1];
  let offset = sway;
  while (points.length < 130 && offset > 0.7) {
    const next: number[] = [];
    for (let i = 0; i < points.length - 2; i += 2) {
      const ax = points[i]!;
      const ay = points[i + 1]!;
      const bx = points[i + 2]!;
      const by = points[i + 3]!;
      next.push(
        ax,
        ay,
        (ax + bx) / 2 + rand(-offset, offset),
        (ay + by) / 2 + rand(-0.3, 0.3) * offset,
      );
    }
    next.push(points[points.length - 2]!, points[points.length - 1]!);
    points = next;
    offset *= 0.54;
  }
  return points;
}

/** Draws one bolt with its side branches and glow into a picture of the whole box. */
export function makeBolt(
  w: number,
  h: number,
  from: { x: number; y: number },
  through: { x: number; y: number },
  hit: { x: number; y: number },
  color: Rgb,
  dpr: number,
): Bolt {
  const unit = Math.min(h, w * 1.1);
  const first = crooked(from.x, from.y, through.x, through.y, Math.abs(through.y - from.y) * 0.17);
  const second =
    hit.y - through.y > 4
      ? crooked(through.x, through.y, hit.x, hit.y, (hit.y - through.y) * 0.15).slice(2)
      : [];
  const trunk = [...first, ...second];
  const branches: Branch[] = [{ points: trunk, width: 1 }];

  const fork = (parent: number[], width: number, amount: number, reach: number) => {
    for (let i = 0; i < amount; i += 1) {
      const at = Math.floor(rand(0.1, 0.82) * (parent.length / 2)) * 2;
      const x = parent[at]!;
      const y = parent[at + 1]!;
      const length = (hit.y - y) * rand(0.3, 0.72) * reach;
      if (length < unit * 0.03) continue;
      const lean = (Math.random() < 0.5 ? -1 : 1) * rand(0.35, 0.95);
      const points = crooked(x, y, x + length * lean, y + length, length * 0.15);
      branches.push({ points, width });
      if (width > 0.3) fork(points, width * 0.5, 2, 0.6);
    }
  };
  fork(trunk, 0.44, 5, 1);

  const resolution = Math.min(dpr, 1.5);
  const { canvas, ctx } = surface(w * resolution, h * resolution);
  ctx.scale(resolution, resolution);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const passes = [
    [0.095, 0.022],
    [0.058, 0.035],
    [0.032, 0.06],
    [0.016, 0.13],
    [0.0085, 0.34],
  ] as const;
  const core = mix(color, WHITE, 0.85);
  for (const { points, width } of branches) {
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(points[0]!, points[1]!);
      for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!);
      ctx.stroke();
    };
    for (const [size, alpha] of passes) {
      ctx.strokeStyle = rgba(color, alpha * (0.35 + width * 0.65));
      ctx.lineWidth = Math.max(1, size * unit * (0.3 + width * 0.7));
      trace();
    }
    ctx.strokeStyle = rgba(core, 0.45 + width * 0.55);
    ctx.lineWidth = Math.max(0.55, 0.0062 * unit * width);
    trace();
  }

  // The channel starts inside the cloud, so its upper end is hidden.
  ctx.globalCompositeOperation = "destination-out";
  const veil = ctx.createLinearGradient(0, from.y, 0, from.y + unit * 0.12);
  veil.addColorStop(0, "#000");
  veil.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w, from.y + unit * 0.12);
  return { picture: canvas, x: from.x, hitX: hit.x, hitY: hit.y };
}

export function glowSprite(color: Rgb): HTMLCanvasElement {
  const { canvas, ctx } = surface(128, 128);
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, rgba(mix(color, WHITE, 0.5), 0.9));
  glow.addColorStop(0.16, rgba(color, 0.5));
  glow.addColorStop(0.45, rgba(color, 0.14));
  glow.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(64, 64, 64, 0, TAU);
  ctx.fill();
  return canvas;
}
