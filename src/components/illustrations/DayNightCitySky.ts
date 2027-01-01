import { clamp, seededRandom, TAU } from "../core/utils";

export type Rgb = readonly [number, number, number];

const hex = (value: string): Rgb => [
  Number.parseInt(value.slice(1, 3), 16),
  Number.parseInt(value.slice(3, 5), 16),
  Number.parseInt(value.slice(5, 7), 16),
];

export const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

export const rgba = ([red, green, blue]: Rgb, alpha = 1): string =>
  `rgba(${Math.round(red)},${Math.round(green)},${Math.round(blue)},${alpha})`;

export function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return { canvas, ctx: canvas.getContext("2d") };
}

/** Any CSS colour as numbers; one that cannot be read (still being typed) becomes `fallback`. */
export function readColor(color: string, fallback: string): Rgb {
  const { ctx } = surface(1, 1);
  if (!ctx) return hex(fallback);
  ctx.fillStyle = CSS.supports("color", color) ? color : fallback;
  ctx.fillRect(0, 0, 1, 1);
  const [red, green, blue] = ctx.getImageData(0, 0, 1, 1).data;
  return [red!, green!, blue!];
}

/** 0–1 with soft ends, while `value` goes from `from` to `to`. */
export const ramp = (value: number, from: number, to: number): number => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Time, then the colours of the sky: top, middle, horizon. 0 is midnight, 0.5 noon. */
const SKIES: ReadonlyArray<readonly [number, Rgb, Rgb, Rgb]> = (
  [
    [0, "#0a0f33", "#1a2159", "#38347a"],
    [0.19, "#121948", "#33306f", "#6d4a86"],
    [0.25, "#3d5299", "#b9779a", "#ffb78c"],
    [0.31, "#4f9ddb", "#a3d4ec", "#ffe5c2"],
    [0.42, "#3b9be6", "#86cbf6", "#dcf2fb"],
    [0.6, "#3f99df", "#92cdf1", "#e9f3ee"],
    [0.68, "#4a84c6", "#b9bfd0", "#ffd9a0"],
    [0.735, "#444790", "#dc6f84", "#ffb25e"],
    [0.79, "#211f5d", "#6f4089", "#e27072"],
    [0.86, "#0f1440", "#262661", "#50407f"],
    [1, "#0a0f33", "#1a2159", "#38347a"],
  ] as const
).map(([time, top, middle, low]) => [time, hex(top), hex(middle), hex(low)] as const);

export interface Mood {
  sky: readonly [Rgb, Rgb, Rgb];
  /** 0 by day, 1 at night. */
  night: number;
  /** Warm light of the low sun, highest at sunrise and sunset. */
  gold: number;
}

export function moodAt(time: number): Mood {
  let index = 1;
  while (index < SKIES.length - 1 && SKIES[index]![0] < time) index += 1;
  const before = SKIES[index - 1]!;
  const after = SKIES[index]!;
  const share = clamp((time - before[0]) / (after[0] - before[0]), 0, 1);
  const color = (slot: 1 | 2 | 3) => mix(before[slot], after[slot], share);
  return {
    sky: [color(1), color(2), color(3)],
    night: Math.max(ramp(time, 0.7, 0.83), 1 - ramp(time, 0.19, 0.3)),
    gold: Math.max(
      ramp(time, 0.62, 0.71) * (1 - ramp(time, 0.75, 0.82)),
      ramp(time, 0.19, 0.25) * (1 - ramp(time, 0.28, 0.36)),
    ),
  };
}

/** One white cloud and its tinted twins: day, golden hour, night. */
function drawCloud(width: number, dpr: number, seed: number): HTMLCanvasElement[] {
  const height = width * 0.46;
  const random = seededRandom(seed);
  const puffs = Array.from({ length: 9 }, (_, index) => {
    const along = (index + 0.5) / 9;
    const hump = Math.sin(along * Math.PI);
    return {
      x: width * (0.14 + along * 0.72),
      y: height * (0.72 - hump * (0.18 + random() * 0.16)),
      r: width * (0.055 + hump * 0.085 + random() * 0.02),
    };
  });
  return (
    [
      ["#ffffff", "#c9dff0"],
      ["#ffe3c6", "#e58c92"],
      ["#47508d", "#2b2f66"],
    ] as const
  ).map(([light, shade]) => {
    const { canvas, ctx } = surface(width * dpr, height * dpr);
    if (!ctx) return canvas;
    ctx.scale(dpr, dpr);
    const fill = ctx.createLinearGradient(0, height * 0.2, 0, height * 0.86);
    fill.addColorStop(0, light);
    fill.addColorStop(0.55, light);
    fill.addColorStop(1, shade);
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (const puff of puffs) {
      ctx.moveTo(puff.x + puff.r, puff.y);
      ctx.arc(puff.x, puff.y, puff.r, 0, TAU);
    }
    ctx.roundRect(width * 0.1, height * 0.62, width * 0.8, height * 0.24, height * 0.12);
    ctx.fill();
    return canvas;
  });
}

export function createSky(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizon: number,
  u: number,
  dpr: number,
) {
  const random = seededRandom(77);
  const stars = Array.from({ length: Math.round(clamp((w * horizon) / 2600, 24, 190)) }, () => ({
    x: random() * w,
    y: random() ** 1.3 * horizon * 0.95,
    r: (0.16 + random() ** 3 * 0.42) * clamp(u, 2.4, 6),
    phase: random() * TAU,
  }));
  const cloudCount = clamp(Math.round(w / (u * 46)) + 1, 2, 9);
  const clouds = Array.from({ length: cloudCount }, (_, i) => {
    const width = u * (22 + random() * 18);
    return {
      x: ((i + 0.2 + random() * 0.5) / cloudCount) * (w + u * 60),
      y: u * (5 + random() * 20),
      width,
      pace: 0.6 + random() * 0.7,
      looks: drawCloud(width, dpr, 11 + i * 17),
    };
  });
  /** Loops far longer than anybody watches, so no star falls twice in the same place soon. */
  const falls = Array.from({ length: 7 }, () => ({ x: random(), y: random() * 0.4 }));

  const body = (time: number, rise: number) => {
    const share = (((time - rise + 1) % 1) + 1) % 1;
    const along = share / 0.5;
    if (along > 1.12 && along < 1.88) return null;
    const p = along > 1.5 ? along - 2 : along;
    return {
      x: w * (0.5 + (p - 0.5) * 0.86),
      y: horizon - Math.sin(p * Math.PI) * (horizon - u * 15),
      height: Math.sin(p * Math.PI),
    };
  };

  const glow = (x: number, y: number, r: number, color: Rgb, alpha: number) => {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (let i = 0; i <= 6; i += 1)
      light.addColorStop(i / 6, rgba(color, alpha * (1 - i / 6) ** 2.2));
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  return (time: number, mood: Mood, clock: number) => {
    const fill = ctx.createLinearGradient(0, 0, 0, horizon + u * 12);
    fill.addColorStop(0, rgba(mood.sky[0]));
    fill.addColorStop(0.52, rgba(mood.sky[1]));
    fill.addColorStop(1, rgba(mood.sky[2]));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, w, horizon + u * 20);

    const dark = ramp(mood.night, 0.45, 1);
    if (dark > 0) {
      ctx.fillStyle = "#fff";
      for (const star of stars) {
        ctx.globalAlpha =
          dark *
          (0.62 + Math.sin(clock * 0.04 + star.phase) * 0.38) *
          clamp(1.15 - star.y / horizon, 0, 1);
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, TAU);
        ctx.fill();
      }
      const turn = clock / 330;
      const fall = (turn % 1) * 6;
      if (fall < 1) {
        const from = falls[Math.floor(turn) % falls.length]!;
        const x = w * (0.15 + from.x * 0.6) + fall * u * 34;
        const y = horizon * from.y + fall * u * 13;
        const tail = ctx.createLinearGradient(x, y, x - u * 15, y - u * 5.7);
        tail.addColorStop(0, "#fff");
        tail.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = dark * Math.sin(fall * Math.PI);
        ctx.strokeStyle = tail;
        ctx.lineWidth = u * 0.34;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - u * 15, y - u * 5.7);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    const moon = body(time, 0.75);
    if (moon) {
      const r = u * 6.2;
      glow(moon.x, moon.y, r * 5, [188, 200, 255], 0.5 * ramp(mood.night, 0.2, 1));
      const face = ctx.createRadialGradient(
        moon.x - r * 0.35,
        moon.y - r * 0.35,
        r * 0.1,
        moon.x,
        moon.y,
        r,
      );
      face.addColorStop(0, "#fffdf2");
      face.addColorStop(0.7, "#eee9dc");
      face.addColorStop(1, "#c4c3d6");
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.arc(moon.x, moon.y, r, 0, TAU);
      ctx.fill();
      for (const [dx, dy, size] of [
        [-0.3, -0.2, 0.24],
        [0.34, 0.1, 0.17],
        [-0.05, 0.46, 0.2],
        [0.2, -0.5, 0.11],
        [-0.56, 0.26, 0.1],
      ] as const) {
        ctx.fillStyle = "rgba(146,145,178,.34)";
        ctx.beginPath();
        ctx.arc(moon.x + dx * r, moon.y + dy * r, size * r, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.26)";
        ctx.beginPath();
        ctx.arc(moon.x + (dx + 0.04) * r, moon.y + (dy + 0.05) * r, size * r * 0.86, 0, TAU);
        ctx.fill();
      }
    }

    const sun = body(time, 0.25);
    if (sun) {
      const r = u * (7 + (1 - clamp(sun.height, 0, 1)) * 2.4);
      const warm = 1 - ramp(sun.height, 0, 0.6);
      const color = mix([255, 240, 176], [255, 128, 62], warm);
      glow(sun.x, sun.y, r * (6 + warm * 3), mix(color, [255, 255, 255], 0.2), 0.75);
      const disc = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, r);
      disc.addColorStop(0, rgba(mix(color, [255, 255, 255], 0.75)));
      disc.addColorStop(0.75, rgba(mix(color, [255, 255, 255], 0.35)));
      disc.addColorStop(1, rgba(color));
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, r, 0, TAU);
      ctx.fill();
    }

    const room = w + u * 60;
    for (const cloud of clouds) {
      const x = ((cloud.x + clock * 0.02 * u * cloud.pace) % room) - u * 45;
      const layers = [1 - mood.night * 0.4, mood.gold, mood.night * 0.8];
      cloud.looks.forEach((look, index) => {
        const alpha = layers[index]!;
        if (alpha <= 0) return;
        ctx.globalAlpha = alpha * 0.9;
        ctx.drawImage(look, x, cloud.y, cloud.width, cloud.width * 0.46);
      });
    }
    ctx.globalAlpha = 1;
  };
}
