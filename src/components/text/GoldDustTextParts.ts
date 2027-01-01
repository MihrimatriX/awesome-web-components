import { clamp } from "../core/utils";
import { type Rgb, shade, surface } from "./GoldDustTextArt";

const FONT = 'Georgia, "Times New Roman", "Noto Serif", serif';
/** Share of the font size a line takes, and how far the texture reaches past the letters. */
const LINE = 1.06;
const PAD = 0.26;
/** Device pixels one text texture may have: enough for a full-screen hero, kind to memory. */
const MAX_TEXTURE = 1_300_000;
export interface TextLine {
  /** Left and right end of the letters, and the middle of their height. */
  left: number;
  right: number;
  middle: number;
  /** The strip of the texture that belongs to this line. */
  top: number;
  bottom: number;
}

export interface TextTexture {
  lines: TextLine[];
  size: number;
  /** Where the textures sit in the box. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Texture pixels per CSS pixel. */
  ratio: number;
  /** From almost only dust (0) to solid gold (the last one). */
  grains: HTMLCanvasElement[];
  /** The same letters as white heat. */
  bright: HTMLCanvasElement;
  /** The light each line throws around itself, as large as the texture. */
  glows: HTMLCanvasElement[];
  /** Random points inside the letters: x, y, line, x, y, line... */
  points: Float32Array;
}

/** Breaks the phrase into the number of lines that lets the letters grow biggest. */
function breakLines(ctx: CanvasRenderingContext2D, phrase: string, width: number, height: number) {
  ctx.font = `700 100px ${FONT}`;
  const words = phrase.trim().split(/\s+/).filter(Boolean);
  let best = { size: 0, rows: [phrase.trim() || " "] };
  for (let count = 1; count <= Math.min(words.length, 6); count += 1) {
    // Narrowest column that needs no more than `count` rows.
    let rows: string[] = [];
    let limit = Math.max(...words.map((word) => ctx.measureText(word).width));
    for (let tries = 0; tries < 60; tries += 1) {
      rows = [];
      for (const word of words) {
        const joined = rows.length > 0 ? `${rows.at(-1)} ${word}` : word;
        if (rows.length > 0 && ctx.measureText(joined).width <= limit)
          rows[rows.length - 1] = joined;
        else rows.push(word);
      }
      if (rows.length <= count) break;
      limit *= 1.05;
    }
    const widest = Math.max(...rows.map((row) => ctx.measureText(row).width));
    const size = Math.min(
      (width * 0.86 * 100) / Math.max(1, widest),
      (height * 0.66) / (rows.length * LINE),
      height * 0.46,
    );
    if (size > best.size) best = { size, rows };
  }
  return best;
}

function samplePoints(
  solid: HTMLCanvasElement,
  lines: TextLine[],
  box: { x: number; y: number; width: number; height: number },
  count: number,
): Float32Array {
  const scale = Math.min(1, 420 / box.width);
  const [canvas, ctx] = surface(box.width * scale, box.height * scale);
  ctx.drawImage(solid, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const ink: number[] = [];
  for (let i = 3; i < data.length; i += 4) if ((data[i] as number) > 120) ink.push((i - 3) / 4);
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const pixel = ink[Math.floor(Math.random() * ink.length)] ?? 0;
    const x = box.x + ((pixel % canvas.width) + Math.random()) / scale;
    const y = box.y + (Math.floor(pixel / canvas.width) + Math.random()) / scale;
    const line = lines.findIndex((row) => y < row.bottom);
    points.set([x, y, line < 0 ? lines.length - 1 : line], i * 3);
  }
  return points;
}

/** Everything that is slow about one phrase, done once: layout, gold letters, dust stages. */
export function buildTexture(
  phrase: string,
  gold: Rgb,
  tiles: HTMLCanvasElement[],
  box: { width: number; height: number; dpr: number },
  count: number,
): TextTexture {
  const [, probe] = surface(1, 1);
  const { size, rows } = breakLines(probe, phrase, box.width, box.height);
  probe.font = `700 ${size}px ${FONT}`;
  const widths = rows.map((row) => probe.measureText(row).width);
  const pad = size * PAD;
  const width = Math.max(...widths) + pad * 2;
  const height = rows.length * size * LINE + pad * 2;
  const x = (box.width - width) / 2;
  const y = (box.height - height) / 2;
  const ratio = Math.min(box.dpr, Math.sqrt(MAX_TEXTURE / Math.max(1, width * height)));

  const lines: TextLine[] = rows.map((_, index) => {
    const top = pad + index * size * LINE;
    const span = widths[index] as number;
    return {
      left: (box.width - span) / 2,
      right: (box.width + span) / 2,
      middle: y + top + (size * LINE) / 2,
      top: index === 0 ? y : y + top,
      bottom: index === rows.length - 1 ? y + height : y + top + size * LINE,
    };
  });

  const letters = (
    paint: (ctx: CanvasRenderingContext2D, row: string, at: number, base: number) => void,
  ) => {
    const [canvas, ctx] = surface(width * ratio, height * ratio);
    ctx.scale(ratio, ratio);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    for (const [index, row] of rows.entries()) {
      // Georgia's capitals are 0.69 em high: this centres them in the line.
      paint(ctx, row, width / 2, pad + size * LINE * (index + 0.5) + size * 0.345);
    }
    return canvas;
  };

  const solid = letters((ctx, row, at, base) => {
    const metal = ctx.createLinearGradient(0, base - size * 0.72, 0, base + size * 0.04);
    metal.addColorStop(0, shade(gold, 0.72));
    metal.addColorStop(0.28, shade(gold, 0.12));
    metal.addColorStop(0.5, shade(gold, -0.42));
    metal.addColorStop(0.56, shade(gold, 0.5));
    metal.addColorStop(0.8, shade(gold, 0));
    metal.addColorStop(1, shade(gold, -0.55));
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = metal;
    ctx.fillText(row, at, base);
  });
  const ink = solid.getContext("2d") as CanvasRenderingContext2D;
  ink.globalCompositeOperation = "source-atop";
  const specks = clamp((width * height) / 22, 400, 9000);
  const speck = Math.max(0.8, size * 0.011);
  for (let i = 0; i < specks; i += 1) {
    const light = Math.random();
    ink.fillStyle =
      light > 0.5
        ? `rgba(255, 250, 225, ${0.25 + Math.random() * 0.7})`
        : `rgba(70, 26, 0, ${0.15 + Math.random() * 0.4})`;
    const side = speck * (0.5 + Math.random());
    ink.fillRect(Math.random() * width, Math.random() * height, side, side);
  }
  // A lit upper edge and a shaded lower one turn flat letters into relief.
  const edge = (style: string, dy: number) => {
    ink.strokeStyle = style;
    ink.lineWidth = size * 0.022;
    for (const [index, row] of rows.entries()) {
      ink.strokeText(row, width / 2, pad + size * LINE * (index + 0.5) + size * (0.345 + dy));
    }
  };
  edge("rgba(58, 18, 0, 0.55)", -0.011);
  edge("rgba(255, 248, 214, 0.85)", 0.011);

  const grains = tiles.map((tile) => {
    const [canvas, ctx] = surface(solid.width, solid.height);
    ctx.drawImage(solid, 0, 0);
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = ctx.createPattern(tile, "repeat") as CanvasPattern;
    // Grains keep their size in CSS pixels.
    ctx.scale(Math.max(1, ratio * 1.1), Math.max(1, ratio * 1.1));
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  });
  grains.push(solid);

  const bright = letters((ctx, row, at, base) => {
    ctx.fillStyle = shade(gold, 0.86);
    ctx.fillText(row, at, base);
  });

  // One light per line, blurred once at a third of the size; stretched back nobody can tell.
  const glows = lines.map((line) => {
    const small = 0.34;
    const [glow, soft] = surface(width * small, height * small);
    const top = line.top - y;
    const tall = line.bottom - line.top;
    soft.shadowColor = shade(gold, -0.05);
    soft.shadowBlur = size * 0.34 * small;
    // Painted outside the picture, so that only the shadow lands in it.
    soft.shadowOffsetX = glow.width * 2;
    for (let i = 0; i < 2; i += 1) {
      soft.drawImage(
        solid,
        0,
        top * ratio,
        solid.width,
        tall * ratio,
        -glow.width * 2,
        top * small,
        glow.width,
        tall * small,
      );
    }
    return glow;
  });

  return {
    lines,
    size,
    x,
    y,
    width,
    height,
    ratio,
    grains,
    bright,
    glows,
    points: samplePoints(solid, lines, { x, y, width, height }, count),
  };
}
