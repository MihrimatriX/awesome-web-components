import { clamp, seededRandom } from "../core/utils";

/** One line of the headline, in drawing coordinates. */
export interface TextLine {
  text: string;
  width: number;
  left: number;
  /** Top and bottom of the letters, including the widened cut. */
  top: number;
  bottom: number;
  baseline: number;
}

export interface TextLayout {
  lines: TextLine[];
  size: number;
}

const FONT =
  '"Arial Black", "Arial Rounded MT Bold", "Helvetica Neue", "Segoe UI Black", Roboto, Arial, system-ui, sans-serif';
const fontOf = (size: number) => `900 ${size.toFixed(2)}px ${FONT}`;
/** Widening of the inner and the outer cut, in ems. */
const INNER_CUT = 0.035;
const OUTER_CUT = 0.15;
const MEASURE = 100;

/** Splits the words into `count` lines whose widest line is as narrow as possible. */
function breakLines(widths: readonly number[], gap: number, count: number): number[][] {
  const total = widths.reduce((sum, width) => sum + width + gap, -gap);
  let low = Math.max(...widths);
  let high = total;
  const fill = (limit: number) => {
    const lines: number[][] = [[]];
    let used = -gap;
    for (const [index, width] of widths.entries()) {
      if (used + gap + width > limit + 0.01 && (lines.at(-1)?.length ?? 0) > 0) {
        lines.push([]);
        used = -gap;
      }
      lines.at(-1)?.push(index);
      used += gap + width;
    }
    return lines;
  };
  for (let i = 0; i < 18; i += 1) {
    const middle = (low + high) / 2;
    if (fill(middle).length <= count) high = middle;
    else low = middle;
  }
  return fill(high);
}

/** Finds the line breaks that let the words fill the box best. */
export function layoutText(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
): TextLayout {
  const words = text.trim().split(/\s+/).filter(Boolean);
  ctx.save();
  ctx.font = fontOf(MEASURE);
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${MEASURE * 0.03}px`;
  const gap = ctx.measureText(" ").width / MEASURE;
  const widths = words.map((word) => ctx.measureText(word).width / MEASURE);
  const box = ctx.measureText(text);
  const rise = box.actualBoundingBoxAscent / MEASURE;
  const fall = Math.max(0, box.actualBoundingBoxDescent / MEASURE);
  ctx.restore();

  const row = rise + fall + 0.24;
  let best = { size: 0, groups: [[0]] as number[][] };
  for (let count = 1; count <= Math.min(words.length, 8); count += 1) {
    const groups = breakLines(widths, gap, count);
    const widest = Math.max(
      ...groups.map((line) => line.reduce((sum, at) => sum + (widths[at] ?? 0) + gap, -gap)),
    );
    const size = Math.min(
      (width * 0.87) / (widest + OUTER_CUT),
      (height * 0.84) / (groups.length * row),
      height * 0.72,
    );
    if (size > best.size) best = { size, groups };
  }

  const { size, groups } = best;
  const blockTop = (height - groups.length * row * size) / 2;
  const lines = groups.map((group, index): TextLine => {
    const lineWidth = group.reduce((sum, at) => sum + (widths[at] ?? 0) + gap, -gap) * size;
    const baseline = blockTop + (index * row + 0.12 + rise) * size;
    return {
      text: group.map((at) => words[at]).join(" "),
      width: lineWidth,
      // The tracking after the last letter would push the line off centre.
      left: (width - lineWidth + size * 0.03) / 2,
      top: baseline - (rise + INNER_CUT / 2) * size,
      bottom: baseline + (fall + INNER_CUT / 2) * size,
      baseline,
    };
  });
  return { lines, size };
}

function surface(width: number, height: number, dpr: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  ctx.scale(dpr, dpr);
  return { canvas, ctx };
}

/** How light a CSS colour is, 0–1, painted and read back. */
function lightness(color: string): number {
  const { ctx } = surface(1, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
}

/** A tile of paper fibre: barely visible, but it keeps the sheet from looking like plastic. */
function grain(): HTMLCanvasElement {
  const { canvas, ctx } = surface(128, 128, 1);
  const random = seededRandom(5);
  const pixels = ctx.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const tone = random() < 0.5 ? 0 : 255;
    pixels.data.fill(tone, i, i + 3);
    pixels.data[i + 3] = random() * 6;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/**
 * The sheet with the letters cut out, in two layers: the top one cut a little wider than the
 * one below. Everything that moves is drawn first and only shows through the letters.
 */
export function cutPaper(
  layout: TextLayout,
  width: number,
  height: number,
  dpr: number,
  background: string,
  color: string,
): HTMLCanvasElement {
  const { lines, size } = layout;
  const fibre = grain();
  // The same highlight that shapes white paper would turn dark paper grey.
  const shine = lightness(background) ** 1.5;

  const sheet = (cut: number, fill: string, tint: number) => {
    const { canvas, ctx } = surface(width, height, dpr);
    ctx.fillStyle = "#eef3f4";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
    if (tint > 0) {
      ctx.globalAlpha = tint;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    const light = ctx.createLinearGradient(0, 0, width * 0.6, height);
    light.addColorStop(0, `rgba(255,255,255,${(0.08 + shine * 0.44).toFixed(3)})`);
    light.addColorStop(0.55, "rgba(255,255,255,0)");
    light.addColorStop(1, "rgba(20,50,80,0.1)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);
    const pattern = ctx.createPattern(fibre, "repeat");
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    ctx.strokeStyle = "#000";
    ctx.font = fontOf(size);
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${(size * 0.03).toFixed(2)}px`;
    ctx.lineJoin = "round";
    ctx.lineWidth = cut * size;
    for (const line of lines) {
      ctx.fillText(line.text, line.left, line.baseline);
      ctx.strokeText(line.text, line.left, line.baseline);
    }
    return canvas;
  };

  const { canvas, ctx } = surface(width, height, dpr);
  const lay = (layer: HTMLCanvasElement, depth: number) => {
    const edge = clamp(size * 0.012, 0.8, 2.4);
    // The cut edge that faces the light, seen along the lower rim of every opening.
    const { canvas: rim, ctx: rimCtx } = surface(width, height, dpr);
    rimCtx.drawImage(layer, 0, -edge, width, height);
    rimCtx.globalCompositeOperation = "source-in";
    rimCtx.fillStyle = background;
    rimCtx.fillRect(0, 0, width, height);
    rimCtx.globalCompositeOperation = "source-atop";
    rimCtx.fillStyle = `rgba(255,255,255,${(0.3 + shine * 0.7).toFixed(3)})`;
    rimCtx.fillRect(0, 0, width, height);

    ctx.save();
    // Shadow lengths ignore the transform, so they are given in device pixels.
    ctx.shadowColor = "rgba(8, 38, 66, 0.5)";
    ctx.shadowBlur = size * depth * 1.5 * dpr;
    ctx.shadowOffsetX = size * depth * 0.35 * dpr;
    ctx.shadowOffsetY = size * depth * dpr;
    ctx.drawImage(rim, 0, 0, width, height);
    ctx.restore();
    ctx.drawImage(layer, 0, 0, width, height);
  };
  lay(sheet(INNER_CUT, background, 0.16), 0.05);
  lay(sheet(OUTER_CUT, background, 0), 0.032);
  return canvas;
}
