import { clamp, type Point, rand } from "../core/utils";
import { framePicture, type Picture, type PictureFit, samplePicture } from "./PixelImageSource";

export interface StrokePlan {
  x: number;
  y: number;
  /** 0 removes the old picture, 1 broad threads, 2 normal ones, 3 fine ones for detail. */
  layer: number;
}

export interface SketchPlan {
  /** In drawing order. */
  strokes: StrokePlan[];
  /** Direction of the threads at a point, in radians. */
  angleAt: (x: number, y: number) => number;
  /** Null outside the picture. `soft` leaves out small details. */
  colorAt: (x: number, y: number, soft: boolean) => readonly [number, number, number] | null;
  /** Paints with the picture itself when scripts may not read its colours. */
  pattern: CanvasPattern | null;
}

interface SketchSettings {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  scale: number;
  fit: PictureFit;
  /** Threads for a picture that fills the box. */
  count: number;
  /** The drawing grows outwards from here. */
  origin: Point;
  /** Another picture is on the canvas and has to go. */
  eraseFirst: boolean;
}

/** Empty margin around a picture, as a part of the box's shorter side. */
export const FRAME_MARGIN = 0.085;

/** Blurs a grid in place with a running average, along rows and then columns. */
function blur(values: Float32Array, cols: number, rows: number, radius: number): void {
  const line = new Float32Array(Math.max(cols, rows));
  const pass = (start: number, stride: number, length: number) => {
    let sum = 0;
    const at = (i: number) => values[start + clamp(i, 0, length - 1) * stride]!;
    for (let i = -radius; i <= radius; i += 1) sum += at(i);
    for (let i = 0; i < length; i += 1) {
      line[i] = sum / (radius * 2 + 1);
      sum += at(i + radius + 1) - at(i - radius);
    }
    for (let i = 0; i < length; i += 1) values[start + i * stride] = line[i]!;
  };
  for (let y = 0; y < rows; y += 1) pass(y * cols, 1, cols);
  for (let x = 0; x < cols; x += 1) pass(x, cols, rows);
}

/**
 * Plans a drawing: where each thread starts and which way it runs. Threads follow the
 * outlines in the picture, and a slow random flow where there are none.
 */
export function createSketchPlan(picture: Picture, settings: SketchSettings): SketchPlan {
  const { ctx, width: w, height: h, scale, fit, origin, eraseFirst } = settings;
  const frame = framePicture(picture, w, h, Math.min(w, h) * FRAME_MARGIN, fit);
  // A picture that leaves part of the box empty needs fewer threads for the same density.
  const count = settings.count * Math.min(1, (frame.width * frame.height) / (w * h * 0.75));
  const shrink = Math.max(1, Math.max(frame.width, frame.height) / 420);
  const cols = Math.max(2, Math.round(frame.width / shrink));
  const rows = Math.max(2, Math.round(frame.height / shrink));
  const { data } = samplePicture(picture, frame, cols, rows);

  const waves = Array.from({ length: 4 }, (_, i) => ({
    kx: rand(-1, 1) * (0.006 + i * 0.004),
    ky: rand(-1, 1) * (0.006 + i * 0.004),
    phase: rand(0, 6.28),
  }));
  const gridX = cols / frame.width;
  const gridY = rows / frame.height;
  const flow = (x: number, y: number) => {
    let angle = 0;
    for (const { kx, ky, phase } of waves) angle += Math.sin((x * kx + y * ky) / scale + phase);
    return angle * 0.55;
  };

  const angles = new Float32Array(cols * rows);
  const detail = new Float32Array(cols * rows);
  const light = new Float32Array(cols * rows);
  if (data) {
    for (let i = 0; i < light.length; i += 1) {
      const sum = data[i * 4]! * 0.35 + data[i * 4 + 1]! * 0.45 + data[i * 4 + 2]! * 0.2;
      light[i] = (sum * data[i * 4 + 3]!) / 255;
    }
    // The averaged structure tensor gives one steady direction along an edge, where plain
    // gradients on its two sides would cancel out.
    const xx = new Float32Array(light.length);
    const xy = new Float32Array(light.length);
    const yy = new Float32Array(light.length);
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const i = y * cols + x;
        const gx = light[x < cols - 1 ? i + 1 : i]! - light[x > 0 ? i - 1 : i]!;
        const gy = light[y < rows - 1 ? i + cols : i]! - light[y > 0 ? i - cols : i]!;
        xx[i] = gx * gx;
        xy[i] = gx * gy;
        yy[i] = gy * gy;
      }
    }
    for (const part of [xx, xy, yy]) {
      blur(part, cols, rows, 2);
      blur(part, cols, rows, 3);
    }
    for (let i = 0; i < angles.length; i += 1) {
      const strength = xx[i]! + yy[i]!;
      const pull = strength / (strength + 6);
      const edge = Math.atan2(2 * xy[i]!, xx[i]! - yy[i]!) + Math.PI;
      const drift = flow((i % cols) / gridX, Math.floor(i / cols) / gridY) * 2;
      // Averaged at the doubled angle, since a direction and its opposite are the same.
      angles[i] =
        Math.atan2(
          Math.sin(edge) * pull + Math.sin(drift) * (1 - pull),
          Math.cos(edge) * pull + Math.cos(drift) * (1 - pull),
        ) / 2;
      detail[i] = Math.min(1, Math.sqrt(strength) / 22);
    }
  }

  // Broad threads work from a blurred copy: they fill the ground under small details, which
  // finer threads then add on top. Otherwise every detail would sit in a dark gap.
  // See-through parts are weighted out, or their black would leak into the edges.
  const soft = data
    ? [3, 0, 1, 2].map((channel) => {
        const values = new Float32Array(cols * rows);
        for (let i = 0; i < values.length; i += 1) {
          const alpha = data[i * 4 + 3]! / 255;
          values[i] = channel === 3 ? alpha : data[i * 4 + channel]! * alpha;
        }
        blur(values, cols, rows, 3);
        blur(values, cols, rows, 3);
        return values;
      })
    : null;

  const cellAt = (x: number, y: number): number => {
    const col = Math.floor((x - frame.x) * gridX);
    const row = Math.floor((y - frame.y) * gridY);
    return col < 0 || row < 0 || col >= cols || row >= rows ? -1 : row * cols + col;
  };

  let pattern: CanvasPattern | null = null;
  if (!data) {
    // Painted at full size onto a canvas as large as the box, so it lines up as a pattern.
    const sheet = document.createElement("canvas");
    sheet.width = Math.ceil(w);
    sheet.height = Math.ceil(h);
    const sc = sheet.getContext("2d");
    const { sx, sy, sw, sh, x, y, width, height } = frame;
    const copy = (from: readonly number[], to: readonly number[]) =>
      sc?.drawImage(
        picture.source,
        ...(from as [number, number, number, number]),
        ...(to as [number, number, number, number]),
      );
    // Its border is stretched outwards: threads that stick out past the edge need a colour.
    const right = w - x - width;
    const bottom = h - y - height;
    copy([sx, sy, sw, sh], [0, 0, w, h]);
    copy([sx, sy, sw, 1], [x, 0, width, y]);
    copy([sx, sy + sh - 1, sw, 1], [x, h - bottom, width, bottom]);
    copy([sx, sy, 1, sh], [0, y, x, height]);
    copy([sx + sw - 1, sy, 1, sh], [w - right, y, right, height]);
    copy([sx, sy, sw, sh], [x, y, width, height]);
    pattern = ctx.createPattern(sheet, "no-repeat");
  }

  const strokes: StrokePlan[] = [];
  const order: number[] = [];
  const reach = Math.hypot(Math.max(origin.x, w - origin.x), Math.max(origin.y, h - origin.y));
  const add = (x: number, y: number, layer: number, late: number) => {
    strokes.push({ x, y, layer });
    order.push(Math.hypot(x - origin.x, y - origin.y) / reach + late);
  };

  // Golden-ratio steps spread the starts evenly, without the clumps and gaps of random ones.
  const spread = (total: number, visit: (fx: number, fy: number) => void) => {
    const offset = Math.random();
    for (let i = 1; i <= total; i += 1) {
      visit((offset + i * 0.7548776662) % 1, (offset + i * 0.5698402909) % 1);
    }
  };
  if (eraseFirst) {
    const size = clamp(scale, 0.6, 1.5);
    spread(Math.round((w * h) / (size * size * 41)), (fx, fy) =>
      add(fx * w, fy * h, 0, rand(-0.12, -0.03)),
    );
  }
  const inside = (layer: number, from: number, to: number) => (fx: number, fy: number) =>
    add(frame.x + fx * frame.width, frame.y + fy * frame.height, layer, rand(from, to));
  spread(Math.round(count * 0.38), inside(1, 0, 0.24));
  // The dark ground shows most between light threads: a sun or a cloud gets a thicker weave.
  spread(Math.round(count * 0.34), (fx, fy) => {
    const x = frame.x + fx * frame.width;
    const y = frame.y + fy * frame.height;
    if (Math.random() * 90 < (light[cellAt(x, y)] ?? 0) - 160) add(x, y, 1, rand(0.1, 0.4));
  });
  spread(Math.round(count * 0.34), inside(2, 0.12, 0.65));
  spread(Math.round(count * 0.28), (fx, fy) => {
    const x = frame.x + fx * frame.width;
    const y = frame.y + fy * frame.height;
    const cell = cellAt(x, y);
    // Fine threads gather where the picture has detail.
    if (Math.random() < 0.35 + 0.65 * (detail[cell] ?? 0)) add(x, y, 3, rand(0.35, 0.95));
  });
  const sorted = Array.from(order.keys()).sort((a, b) => order[a]! - order[b]!);

  return {
    strokes: sorted.map((i) => strokes[i]!),
    pattern,
    angleAt: (x, y) => {
      const cell = data ? cellAt(x, y) : -1;
      return cell < 0 ? flow(x - frame.x, y - frame.y) : angles[cell]!;
    },
    colorAt: (x, y, blurred) => {
      const cell = cellAt(x, y);
      if (cell < 0) return null;
      if (!data || !soft) return [128, 128, 128];
      if (data[cell * 4 + 3]! < 100) return null;
      if (blurred) {
        const cover = soft[0]![cell]!;
        return [soft[1]![cell]! / cover, soft[2]![cell]! / cover, soft[3]![cell]! / cover];
      }
      return [data[cell * 4]!, data[cell * 4 + 1]!, data[cell * 4 + 2]!];
    },
  };
}
