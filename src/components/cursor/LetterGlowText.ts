const FONT = 'ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, monospace';

export interface Glyphs {
  /** Width and height of one picture in CSS pixels; the letter sits in its centre. */
  side: number;
  get: (char: string) => HTMLCanvasElement;
}

/** Letters drawn once each, glow included, because shadows are far too slow to draw per frame. */
export function makeGlyphs(size: number, dpr: number, color: string, glow: number): Glyphs {
  const side = Math.ceil(size * (glow > 0 ? 3.2 : 1.7));
  // The letters grow while they glow, so the pictures are a little larger than needed.
  const ratio = dpr * 1.5;
  const made = new Map<string, HTMLCanvasElement>();
  return {
    side,
    get: (char) => {
      let sprite = made.get(char);
      if (!sprite) {
        sprite = document.createElement("canvas");
        sprite.width = Math.ceil(side * ratio);
        sprite.height = sprite.width;
        const ctx = sprite.getContext("2d");
        if (ctx) {
          ctx.scale(ratio, ratio);
          ctx.font = `600 ${size}px ${FONT}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = color;
          const y = side / 2 + size * 0.05;
          if (glow > 0) {
            ctx.shadowColor = color;
            ctx.shadowBlur = size * glow * ratio;
            ctx.globalAlpha = 0.9;
            ctx.fillText(char, side / 2, y);
            ctx.shadowBlur = size * glow * 0.35 * ratio;
            ctx.globalAlpha = 1;
          }
          ctx.fillText(char, side / 2, y);
        }
        made.set(char, sprite);
      }
      return sprite;
    },
  };
}

/** A round patch of the page's colour with soft edges. */
export function makePlate(size: number, dpr: number, color: string): HTMLCanvasElement {
  const plate = document.createElement("canvas");
  plate.width = Math.ceil(size * 2 * dpr);
  plate.height = plate.width;
  const ctx = plate.getContext("2d");
  if (!ctx) return plate;
  const half = plate.width / 2;
  const mask = ctx.createRadialGradient(half, half, 0, half, half, half);
  mask.addColorStop(0, "#000");
  mask.addColorStop(0.45, "rgba(0,0,0,.9)");
  mask.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, plate.width, plate.height);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, plate.width, plate.height);
  return plate;
}

export interface MessageLine {
  row: number;
  col: number;
  length: number;
}

export interface MessagePlan {
  size: number;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  lines: MessageLine[];
  /** The sentence's letters by cell number (row * cols + col). */
  chars: Map<number, string>;
}

function wrap(words: readonly string[], width: number): string[] {
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && [...last].length + 1 + [...word].length <= width) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else lines.push(word);
  }
  return lines;
}

/**
 * Divides the box into letter cells and finds the wrapping of the sentence that fills it
 * best. Letters shrink when a long sentence would not fit otherwise.
 */
export function layoutMessage(
  message: string,
  width: number,
  height: number,
  wanted: number,
): MessagePlan {
  const words = message.trim().split(/\s+/).filter(Boolean);
  const longest = Math.max(1, ...words.map((word) => [...word].length));
  let size = wanted;

  for (;;) {
    const cellW = size * 0.86;
    const cellH = size * 1.18;
    const cols = Math.ceil(width / cellW);
    const rows = Math.ceil(height / cellH);
    const roomX = Math.floor(width / cellW) - 2;
    const roomY = Math.floor(height / cellH) - 1;

    let best: { lines: string[]; spread: number; score: number } | null = null;
    for (let limit = longest; limit <= Math.max(longest, roomX); limit += 1) {
      const lines = wrap(words, limit);
      const widest = Math.max(1, ...lines.map((line) => [...line].length));
      if (widest > roomX) continue;
      // An empty row between the lines reads better, where there is room for it.
      const spread = lines.length * 2 - 1 <= roomY ? 2 : 1;
      const tall = (lines.length - 1) * spread + 1;
      if (tall > roomY) continue;
      const uneven = lines.reduce((sum, line) => sum + (widest - [...line].length), 0);
      const score =
        Math.abs(widest / roomX - 0.62) +
        Math.abs(tall / roomY - 0.5) +
        (uneven / (lines.length * widest)) * 0.9 +
        (spread === 1 ? 0.4 : 0);
      if (!best || score < best.score) best = { lines, spread, score };
    }

    if (best || size <= 6) {
      const found = best ?? { lines: [], spread: 1 };
      const chars = new Map<number, string>();
      const firstRow = Math.round((rows - ((found.lines.length - 1) * found.spread + 1)) / 2);
      const lines = found.lines.map((line, index) => {
        const letters = [...line];
        const row = firstRow + index * found.spread;
        const col = Math.round((cols - letters.length) / 2);
        letters.forEach((char, at) => {
          if (char !== " ") chars.set(row * cols + col + at, char);
        });
        return { row, col, length: letters.length };
      });
      return { size, cols, rows, cellW, cellH, lines, chars };
    }
    size *= 0.93;
  }
}
