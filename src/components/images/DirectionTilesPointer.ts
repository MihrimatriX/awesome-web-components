import type { Point } from "../core/utils";

/** Unit step towards the edge the overlay comes from or leaves through. */
export interface Side {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

const LEFT: Side = { x: -1, y: 0 };
const RIGHT: Side = { x: 1, y: 0 };
const TOP: Side = { x: 0, y: -1 };
const BOTTOM: Side = { x: 0, y: 1 };

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const contains = (box: Box, { x, y }: Point) =>
  x >= box.left && y >= box.top && x < box.left + box.width && y < box.top + box.height;

/** Boxes of the tiles inside their list; transforms of the pictures do not change them. */
export const tileBoxes = (list: HTMLElement): Box[] =>
  Array.from(list.children as HTMLCollectionOf<HTMLElement>, (item) => ({
    left: item.offsetLeft,
    top: item.offsetTop,
    width: item.offsetWidth,
    height: item.offsetHeight,
  }));

export const tileAt = (boxes: readonly Box[], point: Point): number =>
  boxes.findIndex((box) => contains(box, point));

/**
 * The edge of `box` that the way from `outside` to `inside` crosses. A quick mouse reports
 * its first point deep inside a tile, where the nearest edge would often be the wrong one.
 */
export function crossedSide(box: Box, inside: Point, outside: Point | null): Side {
  if (!outside || contains(box, outside)) {
    const near: Array<[number, Side]> = [
      [inside.x - box.left, LEFT],
      [box.left + box.width - inside.x, RIGHT],
      [inside.y - box.top, TOP],
      [box.top + box.height - inside.y, BOTTOM],
    ];
    return near.reduce((best, edge) => (edge[0] < best[0] ? edge : best))[1];
  }
  const dx = outside.x - inside.x;
  const dy = outside.y - inside.y;
  const edgeX = dx < 0 ? box.left : box.left + box.width;
  const edgeY = dy < 0 ? box.top : box.top + box.height;
  const reachX = dx === 0 ? Infinity : (edgeX - inside.x) / dx;
  const reachY = dy === 0 ? Infinity : (edgeY - inside.y) / dy;
  if (reachX < reachY) return dx < 0 ? LEFT : RIGHT;
  return dy < 0 ? TOP : BOTTOM;
}

/** The side of `from` that faces `to`. */
export function sideTowards(from: Box, to: Box): Side {
  const dx = to.left - from.left;
  const dy = to.top - from.top;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? LEFT : RIGHT;
  return dy < 0 ? TOP : BOTTOM;
}

export const opposite = ({ x, y }: Side): Side => ({ x: -x as Side["x"], y: -y as Side["y"] });

const X = "--mxac-direction-tiles-x";
const Y = "--mxac-direction-tiles-y";
const PX = "--mxac-direction-tiles-px";
const PY = "--mxac-direction-tiles-py";

const put = (tile: HTMLElement, x: string, y: string, side: Side) => {
  tile.style.setProperty(x, String(side.x));
  tile.style.setProperty(y, String(side.y));
};

const HOME: Side = { x: 0, y: 0 };
/** An overlay that is still on its way out turns round instead of jumping to another edge. */
const LEAVING_MS = 340;
const leftAt = new WeakMap<HTMLElement, number>();

export function openTile(tile: HTMLElement, from: Side): void {
  if (performance.now() - (leftAt.get(tile) ?? -Infinity) > LEAVING_MS) {
    tile.dataset.jump = "";
    put(tile, X, Y, from);
    tile.getBoundingClientRect();
    delete tile.dataset.jump;
  }
  tile.dataset.open = "true";
  put(tile, X, Y, HOME);
  put(tile, PX, PY, opposite(from));
}

export function closeTile(tile: HTMLElement, to: Side): void {
  leftAt.set(tile, performance.now());
  tile.dataset.open = "false";
  put(tile, X, Y, to);
  put(tile, PX, PY, HOME);
}

interface Stop {
  tile: number;
  /** Place in the tile: 0 to 1 is inside. */
  at: Point;
  hold: number;
}

/**
 * The walk of the demo pointer: sideways into the next tile, then out over the edge and back
 * in from above or below. Steps are 1/60 second.
 */
export function demoStop(step: number, start: number, count: number): Stop {
  const round = Math.floor(step / 4);
  const base = start + round * 3;
  const tile = (shift: number) => (base + shift) % count;
  const over = round % 2 === 0 ? 1.1 : -0.1;
  switch (step % 4) {
    case 0:
      return { tile: tile(0), at: { x: 0.5, y: 0.5 }, hold: 50 };
    case 1:
      return { tile: tile(1), at: { x: 0.55, y: 0.46 }, hold: 62 };
    case 2:
      return { tile: tile(1), at: { x: 0.9, y: over }, hold: 0 };
    default:
      return { tile: tile(2), at: { x: 0.4, y: over }, hold: 0 };
  }
}
