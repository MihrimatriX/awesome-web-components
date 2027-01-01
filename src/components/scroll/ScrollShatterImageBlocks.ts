import { clamp, seededRandom, TAU } from "../core/utils";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Block {
  /** Place in the picture, in pixels of the stage. */
  x: number;
  y: number;
  /** Progress of the break at which it lets go. */
  delay: number;
  driftX: number;
  lift: number;
  fall: number;
  spin: number;
  tumble: number;
  axis: number;
}

export interface BlockGrid {
  size: number;
  /** As good as `size`, but a whole number of rows fills the picture. */
  tall: number;
  blocks: Block[];
}

/** Longest delay; the rest of the break is one block's flight. */
const LAST_START = 0.5;

/** Cuts the picture into squares and gives each one its own way down. Same box, same flight. */
export function cutBlocks(
  box: Box,
  stageHeight: number,
  columns: number,
  reach: number,
): BlockGrid {
  const random = seededRandom(columns * 31 + 7);
  const size = box.width / columns;
  const rows = Math.max(1, Math.round(box.height / size));
  const tall = box.height / rows;
  const blocks: Block[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const u = (column + 0.5) / columns;
      const v = (row + 0.5) / rows;
      // It starts at the lower corner next to the headline and eats its way up, raggedly.
      const wave = clamp(u * 0.42 + (1 - v) * 0.58, 0, 1);
      const delay = LAST_START * clamp(wave * 0.72 + random() * 0.28, 0, 1);
      const left = box.x + column * size;
      const top = box.y + row * tall;
      blocks.push({
        x: left,
        y: top,
        delay,
        driftX: (random() - 0.68) * box.width * 0.85 * reach,
        lift: random() * box.height * 0.5 * reach,
        fall: stageHeight - top + size * 2 + random() * stageHeight * 0.5,
        spin: (random() - 0.5) * TAU * 1.5 * reach,
        tumble: (random() - 0.5) * TAU * 1.9 * reach,
        axis: random() * TAU,
      });
    }
  }
  return { size, tall, blocks };
}

/** The picture cropped to the box like `object-fit: cover`, at the canvas's own resolution. */
export function cropPicture(image: HTMLImageElement, box: Box, dpr: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(box.width * dpr));
  canvas.height = Math.max(1, Math.round(box.height * dpr));
  const ctx = canvas.getContext("2d");
  const width = image.naturalWidth || 1600;
  const height = image.naturalHeight || 1000;
  const scale = Math.max(canvas.width / width, canvas.height / height);
  const w = width * scale;
  const h = height * scale;
  ctx?.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  return canvas;
}

/**
 * Draws one break: `back` whole, and in front the blocks of `front` at `progress` (0 whole,
 * 1 all gone). Every frame depends on the progress alone, so it plays backwards too.
 */
export function drawBreak(
  ctx: CanvasRenderingContext2D,
  box: Box,
  { size, tall, blocks }: BlockGrid,
  front: CanvasImageSource,
  back: CanvasImageSource,
  progress: number,
  dpr: number,
): void {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(back, box.x, box.y, box.width, box.height);

  // What still stands throws a soft shade on the picture behind it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();
  ctx.beginPath();
  for (const block of blocks) {
    if (progress <= block.delay) {
      ctx.rect(block.x - size * 0.14, block.y + size * 0.2, size, tall);
    }
  }
  ctx.fillStyle = "rgba(4, 8, 20, 0.34)";
  ctx.fill();
  ctx.beginPath();
  for (const block of blocks) {
    // A hair wider than the grid, or thin seams show between neighbours.
    if (progress <= block.delay) ctx.rect(block.x - 0.3, block.y - 0.3, size + 0.6, tall + 0.6);
  }
  ctx.clip();
  ctx.drawImage(front, box.x, box.y, box.width, box.height);
  ctx.restore();

  for (const block of blocks) {
    const t = (progress - block.delay) / (1 - LAST_START);
    if (t <= 0 || t >= 1) continue;
    const x = block.x + size / 2 + block.driftX * t * (1.4 - 0.4 * t);
    const y = block.y + tall / 2 - block.lift * t * (1 - t) * 2 + block.fall * t * t;
    const flip = Math.cos(block.tumble * t);
    const thin = Math.max(0.06, Math.abs(flip));
    const grow = 1 + Math.sin(Math.PI * Math.min(1, t * 1.3)) * 0.35;

    ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
    // Squash along a tilted axis: the block seems to turn in space, not on the paper.
    ctx.rotate(block.axis + block.spin * t);
    ctx.scale(grow, grow * thin);
    ctx.rotate(-block.axis);
    ctx.drawImage(
      front,
      (block.x - box.x) * dpr,
      (block.y - box.y) * dpr,
      size * dpr,
      tall * dpr,
      -size / 2,
      -tall / 2,
      size,
      tall,
    );
    const shade = (1 - thin) * 0.55 + (flip < 0 ? 0.3 : 0);
    if (shade > 0.03) {
      ctx.fillStyle = `rgba(6, 9, 24, ${shade.toFixed(2)})`;
      ctx.fillRect(-size / 2, -tall / 2, size, tall);
    } else if (shade < 0.01) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.fillRect(-size / 2, -tall / 2, size, tall);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
