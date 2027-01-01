import { clamp } from "../core/utils";

/** A closed outline as x, y pairs, clockwise around the liquid. */
export type Outline = number[];

/** Further away than any blend reaches. */
const FAR = 1e4;
/** Cells outside the box, so liquid that touches an edge still has a closed outline. */
const MARGIN = 3;

export interface Fluid {
  /** Grid spacing in pixels. Anything smaller than about one cell slips through. */
  cell: number;
  clear: () => void;
  /** Rounded box; `grow` pushes its edge out (or in) at a point. */
  addBox: (
    x: number,
    y: number,
    halfWidth: number,
    halfHeight: number,
    radius: number,
    reach: number,
    grow: (x: number, y: number) => number,
  ) => void;
  /** Strand with a radius at each end; the same point twice makes a ball. */
  addStrand: (
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
    blend: number,
  ) => void;
  /** Everything below `surface`. */
  addPool: (surface: (x: number) => number, top: number, blend: number) => void;
  /** Whether the grid point nearest to a place is in the liquid. */
  covers: (x: number, y: number) => boolean;
  outlines: () => Outline[];
}

/** Minimum of two distances with a rounded join: this is what makes the necks. */
function blendMin(a: number, b: number, blend: number): number {
  const overlap = Math.max(0, blend - Math.abs(a - b)) / blend;
  return Math.min(a, b) - overlap * overlap * blend * 0.25;
}

/**
 * Liquid as a grid of distances to its surface. Shapes blend where they meet, and the
 * zero line is traced as a path, so it is drawn sharp at any pixel ratio without a filter.
 */
export function createFluid(width: number, height: number, cell: number): Fluid {
  const cols = Math.ceil(width / cell) + MARGIN * 2 + 1;
  const rows = Math.ceil(height / cell) + MARGIN * 2 + 1;
  const field = new Float32Array(cols * rows);
  // Outline points sit on grid edges: the horizontal ones first, then the vertical ones.
  const vertical = cols * rows;
  const next = new Int32Array(vertical * 2).fill(-1);
  const starts: number[] = [];

  const colOf = (x: number) => clamp(Math.round(x / cell) + MARGIN, 1, cols - 2);
  const rowOf = (y: number) => clamp(Math.round(y / cell) + MARGIN, 1, rows - 2);
  const xOf = (col: number) => (col - MARGIN) * cell;
  const yOf = (row: number) => (row - MARGIN) * cell;

  const link = (from: number, to: number) => {
    next[from] = to;
    starts.push(from);
  };

  const pushPoint = (outline: Outline, edge: number) => {
    const down = edge >= vertical;
    const node = down ? edge - vertical : edge;
    const a = field[node]!;
    const b = field[node + (down ? cols : 1)]!;
    const t = clamp(a / (a - b), 0, 1) * cell;
    outline.push(xOf(node % cols) + (down ? 0 : t), yOf(Math.floor(node / cols)) + (down ? t : 0));
  };

  return {
    cell,
    clear: () => {
      field.fill(FAR);
    },

    addBox: (x, y, halfWidth, halfHeight, radius, reach, grow) => {
      for (
        let row = rowOf(y - halfHeight - reach);
        row <= rowOf(y + halfHeight + reach);
        row += 1
      ) {
        const py = yOf(row);
        const qy = Math.abs(py - y) - halfHeight + radius;
        for (
          let col = colOf(x - halfWidth - reach);
          col <= colOf(x + halfWidth + reach);
          col += 1
        ) {
          const px = xOf(col);
          const qx = Math.abs(px - x) - halfWidth + radius;
          const ox = Math.max(qx, 0);
          const oy = Math.max(qy, 0);
          // Square roots by hand in these loops: Math.hypot is several times slower.
          const distance = Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - radius;
          // Far inside nobody sees the edge move.
          field[row * cols + col] = distance < -reach ? distance : distance - grow(px, py);
        }
      }
    },

    addStrand: (x0, y0, r0, x1, y1, r1, blend) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const lengthSquared = dx * dx + dy * dy;
      const reach = Math.max(r0, r1) + blend + cell * 2;
      const lastRow = rowOf(Math.max(y0, y1) + reach);
      const firstCol = colOf(Math.min(x0, x1) - reach);
      const lastCol = colOf(Math.max(x0, x1) + reach);
      for (let row = rowOf(Math.min(y0, y1) - reach); row <= lastRow; row += 1) {
        const py = yOf(row) - y0;
        for (let col = firstCol; col <= lastCol; col += 1) {
          const px = xOf(col) - x0;
          const t = lengthSquared > 0 ? clamp((px * dx + py * dy) / lengthSquared, 0, 1) : 0;
          const ox = px - dx * t;
          const oy = py - dy * t;
          const distance = Math.sqrt(ox * ox + oy * oy) - r0 - (r1 - r0) * t;
          const node = row * cols + col;
          field[node] = blendMin(field[node]!, distance, blend);
        }
      }
    },

    addPool: (surface, top, blend) => {
      for (let col = 1; col < cols - 1; col += 1) {
        const level = surface(xOf(col));
        for (let row = rowOf(top - blend); row < rows - 1; row += 1) {
          const node = row * cols + col;
          field[node] = blendMin(field[node]!, level - yOf(row), blend);
        }
      }
    },

    covers: (x, y) => field[rowOf(y) * cols + colOf(x)]! < 0,

    // Marching squares. Every crossing has one way in and one way out, so the pieces chain up.
    outlines: () => {
      starts.length = 0;
      for (let row = 0; row < rows - 1; row += 1) {
        for (let col = 0; col < cols - 1; col += 1) {
          const node = row * cols + col;
          const shape =
            (field[node]! < 0 ? 1 : 0) +
            (field[node + 1]! < 0 ? 2 : 0) +
            (field[node + cols + 1]! < 0 ? 4 : 0) +
            (field[node + cols]! < 0 ? 8 : 0);
          if (shape === 0 || shape === 15) continue;
          const top = node;
          const bottom = node + cols;
          const left = vertical + node;
          const right = left + 1;
          if (shape === 1 || shape === 5) link(top, left);
          if (shape === 2 || shape === 10) link(right, top);
          if (shape === 4 || shape === 5) link(bottom, right);
          if (shape === 8 || shape === 10) link(left, bottom);
          if (shape === 3) link(right, left);
          else if (shape === 6) link(bottom, top);
          else if (shape === 12) link(left, right);
          else if (shape === 9) link(top, bottom);
          else if (shape === 7) link(bottom, left);
          else if (shape === 11) link(right, bottom);
          else if (shape === 13) link(top, right);
          else if (shape === 14) link(left, top);
        }
      }

      const outlines: Outline[] = [];
      for (const start of starts) {
        const outline: Outline = [];
        for (let edge = start; edge >= 0 && next[edge]! >= 0; ) {
          pushPoint(outline, edge);
          const following = next[edge]!;
          next[edge] = -1;
          edge = following;
        }
        if (outline.length >= 6) outlines.push(outline);
      }
      return outlines;
    },
  };
}

/** Area inside an outline; negative for a hole. */
export function outlineArea(outline: Outline): number {
  let sum = 0;
  for (let i = 0; i < outline.length; i += 2) {
    const next = (i + 2) % outline.length;
    sum += outline[i]! * outline[next + 1]! - outline[next]! * outline[i + 1]!;
  }
  return sum / 2;
}

/** Adds a closed outline to a path, curving through the middle of every pair of points. */
export function traceOutline(path: Path2D, outline: Outline): void {
  const size = outline.length;
  path.moveTo((outline[size - 2]! + outline[0]!) / 2, (outline[size - 1]! + outline[1]!) / 2);
  for (let i = 0; i < size; i += 2) {
    const x = outline[i]!;
    const y = outline[i + 1]!;
    path.quadraticCurveTo(
      x,
      y,
      (x + outline[(i + 2) % size]!) / 2,
      (y + outline[(i + 3) % size]!) / 2,
    );
  }
  path.closePath();
}

/** Direction the light comes from. */
const LIGHT_X = -0.45;
const LIGHT_Y = -0.89;
/** Where a lit edge shines, as shares of its length: a long streak, then a short dab. */
const STREAK = [0.05, 0.6] as const;
const DAB = 0.71;

/**
 * Adds wet highlights to a path: tapered streaks that run just inside the edges facing
 * the light. They come from the outline itself, so they ride along with every bulge.
 */
export function traceHighlights(
  path: Path2D,
  outline: Outline,
  inset: number,
  thickness: number,
  shortest: number,
): void {
  const count = outline.length / 2;
  const at = (index: number) => ((index + count) % count) * 2;
  const facing = (index: number) => {
    const before = at(index - 2);
    const after = at(index + 2);
    const dx = outline[after]! - outline[before]!;
    const dy = outline[after + 1]! - outline[before + 1]!;
    const length = Math.hypot(dx, dy) || 1;
    return { x: dy / length, y: -dx / length };
  };

  const normals = Array.from({ length: count }, (_, index) => facing(index));
  const lit = normals.map((normal) => normal.x * LIGHT_X + normal.y * LIGHT_Y > 0.66);
  const first = lit.indexOf(false);
  if (first < 0) return;

  for (let offset = 0; offset < count; offset += 1) {
    const begin = first + offset;
    if (!lit[(begin + 1) % count] || lit[begin % count]) continue;
    const lengths = [0];
    let end = begin + 1;
    while (lit[(end + 1) % count]) {
      const a = at(end);
      const b = at(end + 1);
      lengths.push(
        lengths[lengths.length - 1]! +
          Math.hypot(outline[b]! - outline[a]!, outline[b + 1]! - outline[a + 1]!),
      );
      end += 1;
    }
    const total = lengths[lengths.length - 1]!;
    if (total < shortest) continue;

    const upper: number[] = [];
    const lower: number[] = [];
    const [from, to] = STREAK;
    lengths.forEach((length, index) => {
      const t = (length / total - from) / (to - from);
      if (t < 0 || t > 1) return;
      const half = thickness * 0.5 * Math.min(1, Math.sin(Math.PI * t) * 1.7) ** 0.6;
      const node = (begin + 1 + index) % count;
      const normal = normals[node]!;
      const x = outline[node * 2]!;
      const y = outline[node * 2 + 1]!;
      upper.push(x - normal.x * (inset - half), y - normal.y * (inset - half));
      lower.unshift(x - normal.x * (inset + half), y - normal.y * (inset + half));
    });
    const streak = [...upper, ...lower];
    if (streak.length >= 8) traceOutline(path, streak);

    const index = lengths.findIndex((length) => length / total >= DAB);
    const node = (begin + 1 + index) % count;
    const normal = normals[node]!;
    const x = outline[node * 2]! - normal.x * inset;
    const y = outline[node * 2 + 1]! - normal.y * inset;
    const angle = Math.atan2(normal.y, normal.x) + Math.PI / 2;
    path.moveTo(x, y);
    path.ellipse(x, y, thickness * 0.85, thickness * 0.5, angle, 0, Math.PI * 2);
  }
}
