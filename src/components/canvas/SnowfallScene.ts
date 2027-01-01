import { clamp, seededRandom, TAU } from "../core/utils";

export type Rgb = readonly [number, number, number];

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

/**
 * Something snow settles on. `xs` / `ys` trace its bare edge from left to right; `snow`
 * holds how deep the snow lies at each of those points, `room` how much fits there.
 */
export interface Ledge {
  xs: number[];
  ys: number[];
  snow: Float32Array;
  room: Float32Array;
  top: string;
  bottom: string;
}

export interface House {
  x: number;
  /** Ground line under it. */
  base: number;
  width: number;
  wall: number;
  roof: number;
  /** Position of the chimney across the roof, -1 to 1. */
  chimney: number;
  windows: { x: number; y: number; w: number; h: number }[];
  ledge: Ledge;
}

export interface Village {
  /** Sky, mountains and the far forest. */
  back: HTMLCanvasElement;
  /** Village hill with its trees. */
  middle: HTMLCanvasElement;
  homes: HTMLCanvasElement;
  /** Foreground: big firs at the sides. */
  front: HTMLCanvasElement;
  hill: Ledge;
  bank: Ledge;
  houses: House[];
  unit: number;
}

type Curve = (x: number) => number;

function trace(ctx: CanvasRenderingContext2D, top: Curve, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(-4, h + 4);
  for (let x = -4; x <= w + 4; x += 3) ctx.lineTo(x, top(x));
  ctx.lineTo(w + 4, h + 4);
  ctx.closePath();
}

function shade(ctx: CanvasRenderingContext2D, y0: number, y1: number, stops: readonly string[]) {
  const paint = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((stop, i) => {
    paint.addColorStop(i / (stops.length - 1), stop);
  });
  ctx.fillStyle = paint;
}

/** One drooping bough: thick at the trunk, running out to a point. */
function bough(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  reach: number,
  drop: number,
  thick: number,
) {
  ctx.moveTo(x, y - thick);
  ctx.quadraticCurveTo(x + reach * 0.55, y - thick * 0.4 + drop * 0.25, x + reach, y + drop);
  ctx.quadraticCurveTo(x + reach * 0.5, y + thick * 1.5 + drop * 0.55, x, y + thick);
}

/** A fir grown bough by bough from the top, each with a little snow along its upper side. */
function fir(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  height: number,
  needles: string,
  snow: string,
  random: () => number,
) {
  const levels = Math.round(clamp(height / 7, 8, 26));
  const half = height * (0.19 + random() * 0.05);
  const lean = (random() - 0.5) * height * 0.035;
  ctx.fillStyle = needles;
  ctx.fillRect(x - height * 0.013, base - height * 0.12, height * 0.026, height * 0.13);
  ctx.beginPath();
  ctx.moveTo(x + lean, base - height);
  ctx.lineTo(x - half * 0.34, base - height * 0.1);
  ctx.lineTo(x + half * 0.34, base - height * 0.1);
  ctx.fill();
  for (let i = 0; i < levels; i += 1) {
    const t = (i + 0.6) / levels;
    const y = base - height * (0.985 - t * 0.87);
    const cx = x + lean * (1 - t);
    const thick = height * (0.008 + t * 0.016);
    const boughs: [number, number, number][] = [];
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k += 1) {
        const reach = side * half * (0.1 + t ** 0.85 * 0.95) * (1 - k * 0.26);
        boughs.push([
          reach * (0.7 + random() * 0.45),
          height * (0.012 + t * (0.035 + random() * 0.04)),
          ((random() - 0.5) * height * 0.5) / levels,
        ]);
      }
    }
    ctx.fillStyle = needles;
    ctx.beginPath();
    for (const [reach, drop, off] of boughs) {
      bough(ctx, cx, y + off, reach, drop * 1.15, thick * 1.5);
    }
    ctx.fill();
    ctx.fillStyle = snow;
    ctx.beginPath();
    for (const [reach, drop, off] of boughs) {
      if (random() < 0.34) continue;
      const load = 0.3 + random() * 0.4;
      bough(ctx, cx, y + off - thick * 0.9, reach * 0.92, drop * 0.88, thick * load);
    }
    ctx.fill();
  }
}

function makeLedge(
  xs: number[],
  ys: number[],
  room: (i: number) => number,
  top: string,
  bottom: string,
): Ledge {
  const depth = Float32Array.from(xs, (_, i) => room(i));
  return { xs, ys, room: depth, snow: depth.map((value) => value * 0.3), top, bottom };
}

function makeHouse(
  x: number,
  base: number,
  size: number,
  storeys: number,
  random: () => number,
): House {
  const width = size * (1 + random() * 0.22);
  const wall = size * (0.44 + random() * 0.08) * storeys;
  const roof = size * (0.5 + random() * 0.14);
  const eaves = width * 0.1;
  const points = 21;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < points; i += 1) {
    const t = (i / (points - 1)) * 2 - 1;
    xs.push(x + t * (width / 2 + eaves));
    ys.push(base - wall - roof * (1 - Math.abs(t)) + Math.abs(t) * eaves * 0.2);
  }
  const ledge = makeLedge(
    xs,
    ys,
    // Rounded off at the eaves, thickest on the slopes.
    (i) => size * 0.17 * Math.min(1, 0.25 + Math.min(i, points - 1 - i) * 0.3),
    "#f4f8ff",
    "#b9c9ea",
  );
  const pane = size * 0.16;
  const windows = Array.from({ length: storeys * 2 }, (_, i) => ({
    x: x + (i % 2 === 0 ? -0.27 : 0.27) * width - pane / 2,
    y: base - (wall / storeys) * (Math.floor(i / 2) + 0.74),
    w: pane,
    h: pane * 1.25,
  }));
  windows.push({
    x: x - pane * 0.38,
    y: base - wall - roof * 0.42,
    w: pane * 0.76,
    h: pane * 0.8,
  });
  return { x, base, width, wall, roof, chimney: random() < 0.5 ? -0.5 : 0.5, windows, ledge };
}

const WALLS = [
  ["#6e3c46", "#3a2136"],
  ["#55455f", "#2c2340"],
  ["#7a5346", "#3d2836"],
  ["#4a5577", "#272c4c"],
  ["#663a4c", "#36203a"],
] as const;

function drawHouse(ctx: CanvasRenderingContext2D, house: House, size: number, paint: number) {
  const [lighter, dark] = WALLS[paint % WALLS.length]!;
  const { x, base, width, wall, roof } = house;
  const chimneyX = x + house.chimney * width * 0.5;
  ctx.fillStyle = "#3a2f46";
  ctx.fillRect(chimneyX - size * 0.06, base - wall - roof * 0.98, size * 0.12, roof * 0.7);
  ctx.fillStyle = "#e8effc";
  ctx.beginPath();
  ctx.ellipse(chimneyX, base - wall - roof * 0.98, size * 0.075, size * 0.03, 0, 0, TAU);
  ctx.fill();

  const face = ctx.createLinearGradient(0, base - wall - roof, 0, base);
  face.addColorStop(0, lighter);
  face.addColorStop(1, dark);
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.moveTo(x - width / 2, base + size * 0.1);
  ctx.lineTo(x - width / 2, base - wall);
  ctx.lineTo(x, base - wall - roof);
  ctx.lineTo(x + width / 2, base - wall);
  ctx.lineTo(x + width / 2, base + size * 0.1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(20,14,34,.35)";
  ctx.lineWidth = Math.max(0.5, size * 0.012);
  ctx.beginPath();
  for (let y = base - wall * 0.86; y < base; y += size * 0.085) {
    ctx.moveTo(x - width / 2, y);
    ctx.lineTo(x + width / 2, y);
  }
  ctx.stroke();

  ctx.fillStyle = "#241b33";
  ctx.beginPath();
  ctx.roundRect(x - size * 0.075, base - size * 0.31, size * 0.15, size * 0.33, size * 0.02);
  ctx.fill();

  // The bare roof board under the snow.
  const { xs, ys } = house.ledge;
  ctx.strokeStyle = "#2a2038";
  ctx.lineWidth = Math.max(1, size * 0.05);
  ctx.lineJoin = "round";
  ctx.beginPath();
  xs.forEach((px, i) => {
    ctx.lineTo(px, ys[i]!);
  });
  ctx.stroke();

  // Snow drifted up against the walls.
  const drift = ctx.createLinearGradient(0, base - size * 0.08, 0, base + size * 0.16);
  drift.addColorStop(0, "#e3ebff");
  drift.addColorStop(1, "rgba(160,176,220,0)");
  ctx.fillStyle = drift;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.72, base + size * 0.14);
  ctx.quadraticCurveTo(x - width * 0.5, base - size * 0.12, x - width * 0.2, base + size * 0.01);
  ctx.quadraticCurveTo(x, base + size * 0.06, x + width * 0.2, base);
  ctx.quadraticCurveTo(x + width * 0.54, base - size * 0.14, x + width * 0.74, base + size * 0.14);
  ctx.closePath();
  ctx.fill();
}

/** Lit window panes and, apart from them, the light they throw: it is added on top and pulses. */
export function windowLight(village: Village, w: number, h: number, dpr: number, color: Rgb) {
  const panes = surface(w * dpr, h * dpr);
  const halos = surface(w * dpr, h * dpr);
  panes.ctx.scale(dpr, dpr);
  halos.ctx.scale(dpr, dpr);
  halos.ctx.globalCompositeOperation = "lighter";
  const glow = glowSprite(color);
  for (const house of village.houses) {
    for (const pane of house.windows) {
      const fill = panes.ctx.createLinearGradient(0, pane.y, 0, pane.y + pane.h);
      fill.addColorStop(0, rgba(color, 1));
      fill.addColorStop(1, rgba([255, 244, 214], 1));
      panes.ctx.fillStyle = "#2a1d30";
      const frame = pane.w * 0.1;
      panes.ctx.fillRect(pane.x - frame, pane.y - frame, pane.w + frame * 2, pane.h + frame * 2);
      panes.ctx.fillStyle = fill;
      panes.ctx.fillRect(pane.x, pane.y, pane.w, pane.h);
      panes.ctx.fillStyle = "#3a2b3c";
      panes.ctx.fillRect(pane.x + pane.w * 0.45, pane.y, pane.w * 0.1, pane.h);
      panes.ctx.fillRect(pane.x, pane.y + pane.h * 0.42, pane.w, pane.h * 0.08);
      const halo = pane.w * 6.4;
      halos.ctx.globalAlpha = 0.5;
      const cx = pane.x + pane.w / 2;
      const cy = pane.y + pane.h / 2;
      halos.ctx.drawImage(glow, cx - halo / 2, cy - halo / 2, halo, halo);
    }
    const wide = house.width * 2;
    halos.ctx.globalAlpha = 0.62;
    halos.ctx.drawImage(glow, house.x - wide / 2, house.base - wide * 0.17, wide, wide * 0.42);
  }
  return { panes: panes.canvas, halos: halos.canvas };
}

/** Draws the whole winter landscape once and returns the edges snow can settle on. */
export function buildVillage(w: number, h: number, dpr: number): Village {
  const unit = Math.min(h, w * 1.25);
  const random = seededRandom(12);
  const wide = w / h;

  const layer = () => {
    const { canvas, ctx } = surface(w * dpr, h * dpr);
    ctx.scale(dpr, dpr);
    return { canvas, ctx };
  };

  // Sky and distance
  const back = layer();
  shade(back.ctx, 0, h * 0.8, ["#0c1538", "#1c2b60", "#46548f", "#8f86b6", "#c9a9bf"]);
  back.ctx.fillRect(0, 0, w, h);
  const stars = Math.round(clamp((w * h) / 2600, 26, 220));
  for (let i = 0; i < stars; i += 1) {
    back.ctx.globalAlpha = 0.2 + random() ** 2 * 0.7;
    back.ctx.fillStyle = "#fff";
    back.ctx.beginPath();
    back.ctx.arc(random() * w, random() ** 1.5 * h * 0.5, 0.4 + random() * 0.85, 0, TAU);
    back.ctx.fill();
  }
  back.ctx.globalAlpha = 1;

  const moon = { x: w * (wide > 1 ? 0.76 : 0.72), y: h * 0.2, r: unit * 0.062 };
  const halo = back.ctx.createRadialGradient(moon.x, moon.y, moon.r, moon.x, moon.y, unit * 0.62);
  halo.addColorStop(0, "rgba(214,224,255,.42)");
  halo.addColorStop(0.25, "rgba(190,205,255,.15)");
  halo.addColorStop(1, "rgba(190,205,255,0)");
  back.ctx.fillStyle = halo;
  back.ctx.fillRect(0, 0, w, h);
  const disc = back.ctx.createRadialGradient(
    moon.x - moon.r * 0.3,
    moon.y - moon.r * 0.3,
    0,
    moon.x,
    moon.y,
    moon.r,
  );
  disc.addColorStop(0, "#fffdf3");
  disc.addColorStop(1, "#dfe3f6");
  back.ctx.fillStyle = disc;
  back.ctx.beginPath();
  back.ctx.arc(moon.x, moon.y, moon.r, 0, TAU);
  back.ctx.fill();
  back.ctx.fillStyle = "rgba(160,172,210,.2)";
  for (const [x, y, r] of [
    [-0.3, 0.1, 0.22],
    [0.28, -0.3, 0.15],
    [0.2, 0.36, 0.2],
    [-0.1, -0.5, 0.1],
  ] as const) {
    back.ctx.beginPath();
    back.ctx.arc(moon.x + x * moon.r, moon.y + y * moon.r, r * moon.r, 0, TAU);
    back.ctx.fill();
  }

  // Two ranges: each peak has a shaded face and, from a jagged crest, a moonlit one.
  for (const range of [0, 1]) {
    const peaks = Math.round(clamp(wide * (range === 0 ? 2.6 : 3.6), 2, 12));
    for (let i = 0; i <= peaks; i += 1) {
      const x = ((i + 0.5 * range + (random() - 0.5) * 0.7) / peaks) * w;
      const y = h * (range === 0 ? 0.33 : 0.43) + random() * h * 0.1;
      const foot = h * 0.72;
      const half = (foot - y) * (0.95 + random() * 0.4);
      const outline: [number, number][] = [];
      for (let k = 0; k <= 16; k += 1) {
        const t = (k / 16) * 2 - 1;
        const bump = k === 8 ? 0 : (random() - 0.42) * (foot - y) * 0.09;
        outline.push([x + t * half, y + (foot - y) * Math.abs(t) ** 0.9 + bump]);
      }
      back.ctx.beginPath();
      for (const [px, py] of outline) back.ctx.lineTo(px, py);
      shade(back.ctx, y, foot, range === 0 ? ["#656ca6", "#8b88b8"] : ["#525a96", "#807fb1"]);
      back.ctx.fill();

      back.ctx.beginPath();
      for (const [px, py] of outline.slice(8)) back.ctx.lineTo(px, py);
      for (let k = 7; k > 0; k -= 1) {
        const t = k / 7;
        const swing = (k % 2 === 0 ? -0.1 : 0.16) + (random() - 0.5) * 0.12;
        back.ctx.lineTo(x + swing * half * t, y + (foot - y) * t);
      }
      shade(back.ctx, y, foot, range === 0 ? ["#aeb6de", "#9a98c6"] : ["#c9d1f0", "#918fc0"]);
      back.ctx.fill();
    }
    shade(back.ctx, h * 0.36, h * 0.72, ["rgba(186,164,196,0)", "rgba(186,164,196,.62)"]);
    back.ctx.fillRect(0, h * 0.36, w, h * 0.36);
  }

  const ridge: Curve = (x) =>
    h * 0.625 - Math.sin(x / (unit * 0.5) + 1) * unit * 0.022 - Math.sin(x / (unit * 0.21)) * 3;
  const count = Math.round(w / (unit * 0.021));
  for (let i = 0; i < count; i += 1) {
    const x = (i + random()) * (w / count);
    const size = unit * (0.07 + random() * 0.085);
    fir(back.ctx, x, ridge(x) + unit * 0.03, size, "#454d80", "rgba(150,160,205,.55)", random);
  }
  trace(back.ctx, (x) => ridge(x) + unit * 0.015, w, h);
  shade(back.ctx, h * 0.6, h * 0.75, ["#8d95c6", "#a5acd8"]);
  back.ctx.fill();

  // Village hill
  const middle = layer();
  const hillTop: Curve = (x) => {
    const t = (x / w - 0.47) * Math.min(2.2, wide);
    return h * 0.71 + t * t * unit * 0.15 + Math.sin(x / (unit * 0.24) + 2) * unit * 0.008;
  };
  for (let i = 0; i < Math.round(wide * 15); i += 1) {
    const x = random() * w;
    const size = unit * (0.1 + random() * 0.1);
    fir(middle.ctx, x, hillTop(x) + 3, size, "#2b3466", "rgba(188,200,236,.72)", random);
  }
  trace(middle.ctx, hillTop, w, h);
  shade(middle.ctx, h * 0.68, h * 0.95, ["#c6d2f2", "#8f9fd2", "#6878b4"]);
  middle.ctx.fill();

  const size = unit * 0.13;
  // Place along the hill, scale, storeys and how far down the slope it stands.
  const plots = [
    [-0.47, 0.84, 1, 0.022],
    [0.03, 0.92, 2, 0.016],
    [0.56, 1.02, 1, 0.06],
    [-1.02, 1.05, 1, 0.046],
    [1.08, 0.86, 1, 0.02],
  ] as const;
  const reach = Math.min(w * 0.31, unit * 0.47);
  const homes = layer();
  const houses = plots.slice(0, wide > 1.15 ? 5 : 3).map(([at, scale, storeys, down]) => {
    const x = w * 0.47 + at * reach;
    return makeHouse(x, hillTop(x) + unit * down, size * scale, storeys, random);
  });
  // Nearer houses stand lower, so they are drawn last.
  houses.sort((a, b) => a.base - b.base);
  houses.forEach((house, i) => {
    drawHouse(homes.ctx, house, size, i);
  });

  // Foreground
  const front = layer();
  const bankTop: Curve = (x) => {
    const t = x / w;
    const sides = (t - 0.52) ** 2 * 0.34 * Math.min(1, h / w + 0.35);
    return h * 0.895 - sides * unit + Math.sin(x / (unit * 0.3) + 4) * unit * 0.011;
  };
  const sides = [
    [0.02, 0.56],
    [0.115, 0.36],
    [0.985, 0.62],
    [0.895, 0.33],
  ] as const;
  // The pines frame the village; they give way rather than hide the houses at its ends.
  const villageLeft = Math.min(...houses.map((house) => house.x - house.width * 0.62));
  const villageRight = Math.max(...houses.map((house) => house.x + house.width * 0.62));
  for (const [at, tall] of sides) {
    const inset = wide > 1 ? at : at < 0.5 ? at * 0.4 : 1 - (1 - at) * 0.4;
    const height = unit * tall * (wide > 1 ? 1 : 0.72);
    const branch = height * 0.27;
    const x =
      at < 0.5
        ? Math.min(inset * w, villageLeft - branch)
        : Math.max(inset * w, villageRight + branch);
    fir(front.ctx, x, bankTop(x) + unit * 0.02, height, "#151c42", "#a9b9e4", random);
  }

  // A fence half sunk in the snow.
  const posts = Math.round(clamp(wide * 5, 4, 14));
  const gap = unit * 0.085;
  const fenceX = w * (wide > 1 ? 0.3 : 0.24);
  front.ctx.strokeStyle = "#2a2547";
  front.ctx.lineWidth = unit * 0.008;
  for (const rail of [0.03, 0.05]) {
    front.ctx.beginPath();
    for (let i = 0; i < posts; i += 1) {
      const x = fenceX + i * gap;
      front.ctx.lineTo(x, bankTop(x) - unit * (rail + 0.018));
    }
    front.ctx.stroke();
  }
  for (let i = 0; i < posts; i += 1) {
    const x = fenceX + i * gap;
    const y = bankTop(x);
    front.ctx.fillStyle = "#2a2547";
    front.ctx.fillRect(x - unit * 0.006, y - unit * 0.086, unit * 0.012, unit * 0.1);
    front.ctx.fillStyle = "#eaf0ff";
    front.ctx.beginPath();
    front.ctx.ellipse(x, y - unit * 0.087, unit * 0.0105, unit * 0.008, 0, 0, TAU);
    front.ctx.fill();
  }

  const along = (top: Curve, step: number, room: number, light: string, deep: string) => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let x = -step; x <= w + step; x += step) {
      xs.push(x);
      ys.push(top(x));
    }
    return makeLedge(xs, ys, (i) => room * (0.8 + 0.2 * Math.sin(i * 0.37)), light, deep);
  };
  const step = Math.max(5, w / 90);
  return {
    back: back.canvas,
    middle: middle.canvas,
    homes: homes.canvas,
    front: front.canvas,
    hill: along(hillTop, step, unit * 0.03, "#e4ecff", "#b4c3ea"),
    bank: along(bankTop, step, unit * 0.06, "#f7faff", "#9fb0df"),
    houses,
    unit,
  };
}

/** The snow lying on a ledge, as one smooth shape from its surface down past the bare edge. */
export function drawSnow(ctx: CanvasRenderingContext2D, ledge: Ledge, down: number): void {
  const { xs, ys, snow } = ledge;
  const last = xs.length - 1;
  ctx.beginPath();
  ctx.moveTo(xs[0]!, ys[0]! + down);
  ctx.lineTo(xs[0]!, ys[0]! - snow[0]!);
  for (let i = 1; i < last; i += 1) {
    const x = (xs[i]! + xs[i + 1]!) / 2;
    const y = (ys[i]! - snow[i]! + ys[i + 1]! - snow[i + 1]!) / 2;
    ctx.quadraticCurveTo(xs[i]!, ys[i]! - snow[i]!, x, y);
  }
  ctx.lineTo(xs[last]!, ys[last]! - snow[last]!);
  ctx.lineTo(xs[last]!, ys[last]! + down);
  for (let i = last - 1; i > 0; i -= 1) ctx.lineTo(xs[i]!, ys[i]! + down);
  ctx.closePath();
  ctx.fill();
}

export function flakeSprite(soft: boolean): HTMLCanvasElement {
  const { canvas, ctx } = surface(48, 48);
  const glow = ctx.createRadialGradient(24, 24, 0, 24, 24, 23);
  glow.addColorStop(0, "#fff");
  glow.addColorStop(soft ? 0.18 : 0.4, soft ? "rgba(255,255,255,.72)" : "rgba(250,252,255,.96)");
  glow.addColorStop(soft ? 0.6 : 0.68, soft ? "rgba(240,246,255,.3)" : "rgba(235,243,255,.5)");
  glow.addColorStop(1, "rgba(230,240,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 48, 48);
  return canvas;
}

export function glowSprite(color: Rgb): HTMLCanvasElement {
  const { canvas, ctx } = surface(96, 96);
  const glow = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  glow.addColorStop(0, rgba(color, 0.75));
  glow.addColorStop(0.3, rgba(color, 0.3));
  glow.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 96, 96);
  return canvas;
}
