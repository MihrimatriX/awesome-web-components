import { seededRandom } from "../core/utils";

export type SlideDirection = "left" | "right" | "up" | "down";

/** What slides when one tile is pushed: every tile between it and the gap, one cell each. */
export interface Slide {
  /** Cells of the sliding tiles, from the one next to the gap to the pushed one. */
  cells: number[];
  dx: -1 | 0 | 1;
  dy: -1 | 0 | 1;
}

/** Tiles in reading order; 0 is the gap, which ends up in the last cell. */
export function solvedTiles(size: number): number[] {
  return Array.from({ length: size * size }, (_, index) => (index + 1) % (size * size));
}

export function isSolved(tiles: readonly number[]): boolean {
  return tiles.every((tile, index) => tile === (index + 1) % tiles.length);
}

/** The slide that pushes the tile in `cell` towards the gap, or null when they share no line. */
export function findSlide(tiles: readonly number[], size: number, cell: number): Slide | null {
  const gap = tiles.indexOf(0);
  const row = Math.floor(cell / size);
  const column = cell % size;
  const gapRow = Math.floor(gap / size);
  const gapColumn = gap % size;
  if (cell === gap || cell < 0 || cell >= tiles.length) return null;
  if (row !== gapRow && column !== gapColumn) return null;

  const dx = Math.sign(gapColumn - column) as Slide["dx"];
  const dy = Math.sign(gapRow - row) as Slide["dy"];
  const step = dx + dy * size;
  const cells: number[] = [];
  for (let at = gap - step; at !== cell - step; at -= step) cells.push(at);
  return { cells, dx, dy };
}

export function applySlide(tiles: readonly number[], size: number, slide: Slide): number[] {
  const next = [...tiles];
  const step = slide.dx + slide.dy * size;
  for (const cell of slide.cells) {
    next[cell + step] = tiles[cell]!;
    next[cell] = 0;
  }
  return next;
}

/** Cell of the tile that an arrow key moves: the neighbour that can travel that way. */
export function cellForArrow(tiles: readonly number[], size: number, direction: SlideDirection) {
  const gap = tiles.indexOf(0);
  const row = Math.floor(gap / size);
  const column = gap % size;
  if (direction === "left") return column < size - 1 ? gap + 1 : -1;
  if (direction === "right") return column > 0 ? gap - 1 : -1;
  if (direction === "up") return row < size - 1 ? gap + size : -1;
  return row > 0 ? gap - size : -1;
}

/**
 * Mixes the board with legal slides, so every result can be solved. Sideways and upright
 * slides take turns: two in the same line would only cancel each other.
 */
export function mixTiles(size: number, seed: number, slides: number): number[] {
  const random = seededRandom(seed);
  let tiles = solvedTiles(size);
  for (let i = 0; i < slides || isSolved(tiles); i += 1) {
    const gap = tiles.indexOf(0);
    const row = Math.floor(gap / size);
    const column = gap % size;
    const hop = 1 + Math.floor(random() * (size - 1));
    const cell =
      i % 2 === 0 ? row * size + ((column + hop) % size) : ((row + hop) % size) * size + column;
    const slide = findSlide(tiles, size, cell);
    if (slide) tiles = applySlide(tiles, size, slide);
  }
  return tiles;
}
