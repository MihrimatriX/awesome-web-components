import { clamp, seededRandom, TAU } from "../core/utils";

type Rgb = readonly [number, number, number];

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

/** Sprite box around a character, in font sizes: the rest of it holds the glow. */
export const GLYPH = { box: 2.3 };

export interface Glyph {
  tinted: HTMLCanvasElement;
  white: HTMLCanvasElement;
}

export interface CloudSprites {
  glow: HTMLCanvasElement;
  spark: HTMLCanvasElement;
  streak: HTMLCanvasElement;
  body: HTMLCanvasElement;
  /** The same cloud far away, sunk into the colour of the night. */
  farBody: HTMLCanvasElement;
  line: string;
}

function surface(width: number, height: number) {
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

const rgba = ([r, g, b]: Rgb, alpha: number) => `rgba(${r},${g},${b},${alpha})`;

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  Math.round(from[0] + (to[0] - from[0]) * amount),
  Math.round(from[1] + (to[1] - from[1]) * amount),
  Math.round(from[2] + (to[2] - from[2]) * amount),
];

/** What a reader calls characters: an accent, a flag or a family emoji is several code points. */
function characters(value: string): string[] {
  const text = value.replace(/\s+/g, "");
  const parts =
    typeof Intl !== "undefined" && "Segmenter" in Intl
      ? Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment)
      : Array.from(text);
  return [...new Set(parts)];
}

/** Every character once, drawn with its glow: text drawn per frame would be far slower. */
export function buildGlyphs(text: string, fallback: string, tint: Rgb, pixels: number): Glyph[] {
  const wanted = characters(text);
  const chosen = (wanted.length > 0 ? wanted : characters(fallback)).slice(0, 80);
  const size = Math.ceil(pixels * GLYPH.box);

  const draw = (character: string, color: Rgb, glow: Rgb) => {
    const { canvas, ctx } = surface(size, size);
    ctx.font = `800 ${pixels}px ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = rgba(color, 1);
    ctx.shadowColor = rgba(glow, 0.9);
    ctx.shadowBlur = pixels * 0.42;
    ctx.fillText(character, size / 2, size / 2 + pixels * 0.05);
    ctx.shadowBlur = 0;
    ctx.fillText(character, size / 2, size / 2 + pixels * 0.05);
    return canvas;
  };
  return chosen.map((character) => ({
    tinted: draw(character, mix(tint, WHITE, 0.14), tint),
    white: draw(character, mix(tint, WHITE, 0.85), mix(tint, WHITE, 0.3)),
  }));
}

/** Outline of the cloud as [x, y, radius], in cloud widths around its centre. */
const PUFFS = [
  [-0.36, 0.03, 0.125],
  [0.37, 0.035, 0.118],
  [-0.235, -0.055, 0.15],
  [0.265, -0.045, 0.145],
  [-0.06, -0.135, 0.19],
  [0.135, -0.1, 0.165],
  [-0.14, 0.02, 0.14],
  [0.05, 0.02, 0.15],
  [0.2, 0.035, 0.12],
] as const;

const BODY = 640;

/** The cloud itself: soft puffs lit from inside, with a flat base. */
function cloudBody(tint: Rgb): HTMLCanvasElement {
  const { canvas, ctx } = surface(BODY, BODY * 0.66);
  const centreY = BODY * 0.39;
  ctx.translate(BODY / 2, centreY);
  const unit = BODY * 0.94;
  const base = 0.155;

  ctx.beginPath();
  ctx.rect(-BODY, -BODY, BODY * 2, BODY + base * unit);
  ctx.clip();

  const silhouette = () => {
    ctx.beginPath();
    for (const [x, y, radius] of PUFFS) {
      ctx.moveTo((x + radius) * unit, y * unit);
      ctx.arc(x * unit, y * unit, radius * unit, 0, TAU);
    }
    ctx.roundRect(-0.48 * unit, -0.07 * unit, 0.965 * unit, (base + 0.07) * unit, 0.112 * unit);
  };
  silhouette();
  ctx.fillStyle = rgba(mix(tint, WHITE, 0.72), 1);
  ctx.fill();

  ctx.save();
  silhouette();
  ctx.clip();
  for (const [x, y, radius] of PUFFS) {
    const px = x * unit;
    const py = y * unit;
    const r = radius * unit;
    const ball = ctx.createRadialGradient(px - r * 0.3, py - r * 0.5, r * 0.05, px, py, r);
    ball.addColorStop(0, "rgba(255,255,255,1)");
    ball.addColorStop(0.55, rgba(mix(tint, WHITE, 0.86), 0.92));
    ball.addColorStop(0.9, rgba(mix(tint, WHITE, 0.62), 0.55));
    ball.addColorStop(1, rgba(mix(tint, WHITE, 0.5), 0));
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, TAU);
    ctx.fill();
  }
  const under = ctx.createLinearGradient(0, -0.02 * unit, 0, base * unit);
  under.addColorStop(0, rgba(tint, 0));
  under.addColorStop(0.7, rgba(mix(tint, [150, 70, 160], 0.3), 0.42));
  under.addColorStop(1, rgba(mix(tint, [120, 50, 160], 0.35), 0.72));
  ctx.fillStyle = under;
  ctx.fillRect(-BODY, -BODY, BODY * 2, BODY * 2);
  ctx.restore();
  return canvas;
}

export function buildSprites(tint: Rgb, night: Rgb): CloudSprites {
  const glow = surface(160, 160);
  const halo = glow.ctx.createRadialGradient(80, 80, 0, 80, 80, 80);
  halo.addColorStop(0, rgba(mix(tint, WHITE, 0.2), 0.62));
  halo.addColorStop(0.3, rgba(tint, 0.3));
  halo.addColorStop(0.62, rgba(tint, 0.085));
  halo.addColorStop(1, rgba(tint, 0));
  glow.ctx.fillStyle = halo;
  glow.ctx.fillRect(0, 0, 160, 160);

  const spark = surface(32, 32);
  const point = spark.ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  point.addColorStop(0, "#fff");
  point.addColorStop(0.22, rgba(mix(tint, WHITE, 0.55), 1));
  point.addColorStop(0.45, rgba(tint, 0.35));
  point.addColorStop(1, rgba(tint, 0));
  spark.ctx.fillStyle = point;
  spark.ctx.fillRect(0, 0, 32, 32);

  const streak = surface(24, 128);
  const fall = streak.ctx.createLinearGradient(0, 0, 0, 128);
  fall.addColorStop(0, rgba(tint, 0));
  fall.addColorStop(1, rgba(mix(tint, WHITE, 0.2), 1));
  streak.ctx.fillStyle = fall;
  streak.ctx.fillRect(0, 0, 24, 128);
  const mask = streak.ctx.createLinearGradient(0, 0, 24, 0);
  mask.addColorStop(0, "rgba(0,0,0,0)");
  mask.addColorStop(0.5, "#000");
  mask.addColorStop(1, "rgba(0,0,0,0)");
  streak.ctx.globalCompositeOperation = "destination-in";
  streak.ctx.fillStyle = mask;
  streak.ctx.fillRect(0, 0, 24, 128);

  const body = cloudBody(tint);
  const far = surface(body.width, body.height);
  far.ctx.drawImage(body, 0, 0);
  far.ctx.globalCompositeOperation = "source-atop";
  // Darker towards its base, like a real cloud against the last light.
  const dusk = far.ctx.createLinearGradient(0, 0, 0, body.height * 0.82);
  dusk.addColorStop(0, rgba(mix(night, WHITE, 0.3), 0.55));
  dusk.addColorStop(1, rgba(mix(night, tint, 0.12), 0.8));
  far.ctx.fillStyle = dusk;
  far.ctx.fillRect(0, 0, body.width, body.height);

  return {
    glow: glow.canvas,
    spark: spark.canvas,
    streak: streak.canvas,
    body,
    farBody: far.canvas,
    line: rgba(mix(tint, WHITE, 0.35), 1),
  };
}

export interface CloudPose {
  x: number;
  y: number;
  vx: number;
  width: number;
  light: number;
  phase: number;
  shake: number;
}

export function drawCloud(
  ctx: CanvasRenderingContext2D,
  art: CloudSprites,
  cloud: CloudPose,
  time: number,
): void {
  const { width, light, phase, shake } = cloud;
  const breath = Math.sin(time * 0.035 + phase);
  const jolt = Math.sin(time * 0.9) * shake;
  const pulse = 0.9 + breath * 0.1 + shake * 0.25;

  ctx.save();
  ctx.translate(cloud.x + jolt * width * 0.012, cloud.y + breath * width * 0.012);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, 0.95 * pulse * light);
  ctx.drawImage(art.glow, -width * 1.05, -width * 0.86, width * 2.1, width * 1.66);

  // It leans back a little as it is pulled along.
  ctx.transform(1, 0, clamp(-cloud.vx * 0.03, -0.14, 0.14), 1, 0, 0);
  ctx.scale(1 + breath * 0.012 + shake * 0.03, 1 - breath * 0.014 - shake * 0.04);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  const size = width / 0.94;
  ctx.drawImage(light < 1 ? art.farBody : art.body, -size / 2, -size * 0.39, size, size * 0.66);
  ctx.restore();
}

/** Night sky, a few dim stars and the dark wet floor. */
export function backdropPicture(
  width: number,
  height: number,
  horizon: number,
  night: Rgb,
  tint: Rgb,
): HTMLCanvasElement {
  const { canvas, ctx } = surface(width, height);
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, rgba(mix(night, BLACK, 0.5), 1));
  sky.addColorStop(0.55, rgba(night, 1));
  sky.addColorStop(1, rgba(mix(night, tint, 0.24), 1));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon + 1);

  const random = seededRandom(7);
  const stars = Math.round(clamp((width * height) / 5200, 18, 130));
  for (let i = 0; i < stars; i += 1) {
    ctx.globalAlpha = 0.12 + random() ** 3 * 0.55;
    ctx.fillStyle = rgba(mix(tint, WHITE, 0.7), 1);
    ctx.beginPath();
    ctx.arc(random() * width, random() ** 1.4 * horizon * 0.92, 0.4 + random() * 0.8, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const floor = ctx.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, rgba(mix(night, tint, 0.16), 1));
  floor.addColorStop(0.16, rgba(mix(night, BLACK, 0.22), 1));
  floor.addColorStop(1, rgba(mix(night, BLACK, 0.66), 1));
  ctx.fillStyle = floor;
  ctx.fillRect(0, horizon, width, height - horizon);
  const edge = ctx.createLinearGradient(0, 0, width, 0);
  edge.addColorStop(0, rgba(tint, 0));
  edge.addColorStop(0.5, rgba(mix(tint, WHITE, 0.2), 0.5));
  edge.addColorStop(1, rgba(tint, 0));
  ctx.fillStyle = edge;
  ctx.fillRect(0, horizon, width, 1);
  return canvas;
}
