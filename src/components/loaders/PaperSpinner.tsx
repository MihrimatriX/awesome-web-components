"use client";

import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import type { CanvasEffectProps } from "../core/types";
import { clamp, TAU, toInt, toNumber } from "../core/utils";

export type PaperSpinnerShape = "page" | "round" | "petal";

export interface PaperSpinnerProps extends CanvasEffectProps {
  /** Number of paper leaves (4–28). @default 16 */
  leaves?: number;
  /** Outline of a leaf: a page with rounded corners, a half disc or a petal. @default "page" */
  shape?: PaperSpinnerShape;
  /** How much the leaves bend in the air (0–2). @default 1 */
  curl?: number;
  /** Colour of the paper. @default "#ffffff" */
  color?: string;
  /** Plain colour of the room. @default "#7fa896" */
  background?: string;
}

interface PaperOptions {
  leaves: number;
  shape: PaperSpinnerShape;
  curl: number;
  color: string;
  background: string;
}

interface Strip {
  depth: number;
  tone: number;
  /** x and y of the four corners: inner top, outer top, outer bottom, inner bottom. */
  points: number[];
  outer: boolean;
}

const CYCLE_STEPS = 60 * 5.6;
/** Strips of all leaves together: a few broad leaves show their facets sooner than many. */
const STRIP_BUDGET = 384;
/** Enough steps that neighbouring strips never show as bands. */
const TONES = 256;
/** The point of the cycle at which the fan stands open. */
const OPEN_AT = 0.47;
/** Direction of the closed stack, a little towards the viewer. */
const REST_ANGLE = -0.42;
const PITCH = 0.4;
const CAMERA = 6.5;
const LIGHT = [-0.5, 0.5, 0.71] as const;
/** The floor shadow is drawn and blurred on a small square sheet; half its side in leaf lengths. */
const SHADOW_SIZE = 96;
const SHADOW_REACH = 1.65;
const SHADOW_BLUR = 4;

const smooth = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Half the height of a leaf at `s` (0 at the axis, 1 at the edge), in leaf lengths. */
const OUTLINES: Record<PaperSpinnerShape, (s: number) => number> = {
  page: (s) => {
    const corner = 0.2;
    const past = Math.max(0, s - (1 - corner)) / corner;
    return 0.64 - corner * (1 - Math.sqrt(Math.max(0, 1 - past * past)));
  },
  round: (s) => 0.92 * Math.sqrt(Math.max(0, 1 - s * s)),
  petal: (s) => 0.8 * Math.sin(Math.PI * clamp(0.08 + 0.92 * s ** 0.85, 0, 1)) ** 0.8,
};

/** Where a leaf is cut into strips: closer together towards the edge, where the outline turns. */
const cutStops = (strips: number) =>
  Array.from({ length: strips + 1 }, (_, i) => 1 - (1 - i / strips) ** 1.9);

/**
 * Angle of one leaf. The fan opens with the last leaf first; to close, every leaf goes on in
 * the same direction until all have made a full turn, so nothing ever runs backwards.
 */
function leafAngle(phase: number, index: number, count: number): number {
  const share = index / count;
  const lag = (1 - share) * 0.1;
  const open = smooth((phase - 0.02 - lag) / 0.3);
  const close = smooth((phase - 0.54 - lag) / 0.32);
  const stacked = index * 0.012;
  const fan = stacked + (share * TAU - stacked) * open;
  return fan + (TAU + stacked - fan) * close;
}

/**
 * Blurs the small shadow sheet by averaging shifted copies, sideways and then up and down, twice.
 * Safari has no canvas blur filter; at this size the copies cost next to nothing.
 */
function soften(sheet: CanvasRenderingContext2D, spare: CanvasRenderingContext2D): void {
  let from = sheet;
  let to = spare;
  for (let pass = 0; pass < 4; pass += 1) {
    to.clearRect(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    to.globalCompositeOperation = "lighter";
    to.globalAlpha = 1 / (SHADOW_BLUR * 2 + 1);
    for (let shift = -SHADOW_BLUR; shift <= SHADOW_BLUR; shift += 1) {
      to.drawImage(from.canvas, pass % 2 ? 0 : shift, pass % 2 ? shift : 0);
    }
    to.globalCompositeOperation = "source-over";
    to.globalAlpha = 1;
    [from, to] = [to, from];
  }
}

const setupPaper: CanvasSetup<PaperOptions> = ({
  ctx,
  width: w,
  height: h,
  options,
  loop,
  still,
}) => {
  const size = Math.min(w * 0.39, h * 0.36);
  const centreX = w / 2;
  const centreY = h * 0.455;
  const floorY = centreY + size * 1.17;

  let time = still ? OPEN_AT * CYCLE_STEPS : 0;
  let stops = cutStops(24);
  let painted = "";
  let tones: string[] = [];
  const strips: Strip[] = [];
  const [shade, spareShade] = [0, 1].map(() => {
    const sheet = document.createElement("canvas");
    sheet.width = SHADOW_SIZE;
    sheet.height = SHADOW_SIZE;
    return sheet.getContext("2d")!;
  }) as [CanvasRenderingContext2D, CanvasRenderingContext2D];
  shade.lineCap = "round";
  shade.lineJoin = "round";
  shade.strokeStyle = "#0b1a20";

  /** From the darkest fold to fully lit paper. Shadows take the colour of the room. */
  const mixTones = (color: string, background: string) => {
    if (painted === `${color}|${background}`) return;
    painted = `${color}|${background}`;
    const sheet = document.createElement("canvas");
    sheet.width = TONES;
    sheet.height = 1;
    const sheetCtx = sheet.getContext("2d")!;
    sheetCtx.fillStyle = background;
    sheetCtx.fillRect(0, 0, TONES, 1);
    const dusk = sheetCtx.createLinearGradient(0, 0, TONES, 0);
    dusk.addColorStop(0, "rgba(10,20,30,0.42)");
    dusk.addColorStop(0.5, "rgba(10,20,30,0.1)");
    dusk.addColorStop(1, "rgba(10,20,30,0)");
    sheetCtx.fillStyle = dusk;
    sheetCtx.fillRect(0, 0, TONES, 1);
    sheetCtx.fillStyle = color;
    for (let i = 0; i < TONES; i += 1) {
      sheetCtx.globalAlpha = Math.min(1, 0.2 + 0.8 * (i / (TONES - 1)) ** 1.02);
      sheetCtx.fillRect(i, 0, 1, 1);
    }
    const { data } = sheetCtx.getImageData(0, 0, TONES, 1);
    tones = Array.from({ length: TONES }, (_, i) => `rgb(${[...data.slice(i * 4, i * 4 + 3)]})`);
  };

  const glow = ctx.createRadialGradient(
    w * 0.42,
    h * 0.3,
    0,
    w * 0.45,
    h * 0.4,
    Math.hypot(w, h) * 0.6,
  );
  glow.addColorStop(0, "rgba(255,255,255,0.3)");
  glow.addColorStop(0.5, "rgba(255,255,255,0.06)");
  glow.addColorStop(1, "rgba(0,20,30,0.2)");

  const step = () => {
    time += 1;
  };

  const render = () => {
    const { leaves, shape, curl, color, background } = options();
    mixTones(color, background);
    const cuts = toInt(STRIP_BUDGET / leaves, 24, 18, 56);
    if (stops.length !== cuts + 1) stops = cutStops(cuts);
    const phase = (time / CYCLE_STEPS) % 1;
    const before = Math.max(0, phase - 1 / 120);
    const seconds = time / 60;
    const outline = OUTLINES[shape];

    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // The stack lies to one side of its axis; slide the axis so the closed book is centred.
    const spread = smooth((phase - 0.04) / 0.28) - smooth((phase - 0.62) / 0.34);
    const zoom = size * (1.18 - 0.18 * spread);
    const axisX = centreX - (1 - spread) * zoom * 0.46;
    const turn = REST_ANGLE + TAU * smooth((phase - 0.05) / 0.9);
    const lean = 0.13 * Math.sin(seconds * 0.9) * spread - 0.1 * (1 - spread) + 0.06;
    const bob = Math.sin(seconds * 1.35) * size * 0.022;

    const sinLean = Math.sin(lean);
    const cosLean = Math.cos(lean);
    const sinPitch = Math.sin(PITCH);
    const cosPitch = Math.cos(PITCH);

    strips.length = 0;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const shadow = new Path2D();

    for (let index = 0; index < leaves; index += 1) {
      const angle = leafAngle(phase, index, leaves);
      const speed = angle - leafAngle(before, index, leaves);
      const bend = clamp(curl * (0.34 * spread - speed * 5.5), -1.5, 1.5);

      let x = 0;
      let z = 0;
      let previous: number[] | null = null;
      shadow.moveTo(0, 0);
      for (let k = 0; k <= cuts; k += 1) {
        const s = stops[k]!;
        // Paper bends more towards its free edge.
        const direction = turn + angle + bend * s * s;
        if (k > 0) {
          const length = s - stops[k - 1]!;
          x += Math.cos(direction) * length;
          z += Math.sin(direction) * length;
          shadow.lineTo(x, -z);
        }
        const half = outline(s);
        const corner: number[] = [];
        for (const y of [half, -half]) {
          const leanX = x * cosLean - y * sinLean;
          const leanY = x * sinLean + y * cosLean;
          const near = z * cosPitch + leanY * sinPitch;
          const up = leanY * cosPitch - z * sinPitch;
          const scale = (CAMERA / (CAMERA - near)) * zoom;
          corner.push(axisX + leanX * scale, centreY + bob - up * scale, near);
        }
        if (previous) {
          const [tx, ty, tz, bx, by, bz] = corner as [
            number,
            number,
            number,
            number,
            number,
            number,
          ];
          const [px, py, pz, qx, qy, qz] = previous as [
            number,
            number,
            number,
            number,
            number,
            number,
          ];
          // The side we see: the projected quad turns one way for the front, the other for the back.
          const facing = (tx - px) * (qy - py) - (ty - py) * (qx - px) > 0 ? 1 : -1;
          const nx = -Math.sin(direction) * facing;
          const nz = Math.cos(direction) * facing;
          const lit =
            nx * cosLean * LIGHT[0] + nx * sinLean * LIGHT[1] * 0.6 + nz * (LIGHT[2] * 0.9 + 0.1);
          // Thin paper lets part of the light through when it is lit from behind.
          const glowing = lit > 0 ? lit : -lit * 0.42;
          const fold = 0.34 + 0.66 * s ** 0.75;
          strips.push({
            depth: tz + bz + pz + qz,
            tone: (0.3 + 0.7 * glowing) * (1 - spread * (1 - fold)),
            points: [px, py, tx, ty, bx, by, qx, qy],
            outer: k === cuts,
          });
        }
        previous = corner;
      }
    }

    // Soft shadow: the fan seen from above, laid flat on the floor.
    shade.clearRect(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    shade.save();
    shade.scale(SHADOW_SIZE / 2 / SHADOW_REACH, SHADOW_SIZE / 2 / SHADOW_REACH);
    shade.translate(SHADOW_REACH, SHADOW_REACH);
    shade.lineWidth = 0.3;
    shade.stroke(shadow);
    shade.restore();
    soften(shade, spareShade);
    const reach = zoom * 0.84 * SHADOW_REACH;
    ctx.globalAlpha = 0.32;
    ctx.drawImage(shade.canvas, axisX - reach, floorY - reach * 0.28, reach * 2, reach * 0.56);
    ctx.globalAlpha = 1;

    strips.sort((a, b) => a.depth - b.depth);
    const hairline = Math.max(0.6, size * 0.005);
    for (const { points, tone, outer } of strips) {
      const [ax, ay, bx, by, cx, cy, dx, dy] = points as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      const level = Math.round(clamp(tone, 0, 1) * (TONES - 1));
      ctx.fillStyle = tones[level]!;
      ctx.strokeStyle = tones[level]!;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.lineTo(cx, cy);
      ctx.lineTo(dx, dy);
      ctx.closePath();
      ctx.fill();
      // Hides the seam between two strips of the same leaf.
      ctx.stroke();

      // The cut edge of the sheet catches the light.
      ctx.strokeStyle = tones[Math.min(TONES - 1, level + 56)]!;
      ctx.lineWidth = hairline;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      if (outer) ctx.lineTo(cx, cy);
      else ctx.moveTo(cx, cy);
      ctx.lineTo(dx, dy);
      ctx.stroke();
    }
  };

  return loop(step, { render, warmup: 1 });
};

/** White paper leaves that fan open round an axis like a paper lantern, turn and fold up again. */
export function PaperSpinner({
  leaves = 16,
  shape = "page",
  curl = 1,
  color = "#ffffff",
  background = "#7fa896",
  ...rest
}: PaperSpinnerProps) {
  return (
    <CanvasHost
      {...rest}
      setup={setupPaper}
      options={{
        leaves: toInt(leaves, 16, 4, 28),
        shape: shape in OUTLINES ? shape : "page",
        curl: toNumber(curl, 1, 0, 2),
        color,
        background,
      }}
      defaultHeight={360}
      label="Loading"
    />
  );
}
