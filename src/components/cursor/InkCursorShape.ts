import { clamp, seededRandom } from "../core/utils";

export interface InkDrop {
  x: number;
  y: number;
  r: number;
}

/** Field strength at the edge of a lone drop. Neighbours add up, which makes the necks. */
const EDGE = 0.5625;

/**
 * Melts a set of drops into smooth outlines: the drops' fields are summed on a grid and the
 * line where the sum crosses `EDGE` is traced and rounded off. Drops too small for the grid
 * come back as plain `dots`.
 */
export function createInkShape(width: number, height: number, cell: number) {
  // Room outside the box, so a drop that leaves it is cut by the box and not by the grid.
  const margin = cell * 12;
  const columns = Math.ceil((width + margin * 2) / cell) + 1;
  const rows = Math.ceil((height + margin * 2) / cell) + 1;
  const count = columns * rows;
  const field = new Float32Array(count);
  /** For every grid edge the line crosses: the edge it runs to next. */
  const next = new Int32Array(count * 2).fill(-1);
  const starts: number[] = [];

  const link = (from: number, to: number) => {
    next[from] = to;
    starts.push(from);
  };

  /** Where the outline crosses a grid edge. Ids past `count` are vertical edges. */
  const crossing = (edge: number, out: { x: number; y: number }) => {
    const vertical = edge >= count;
    const at = vertical ? edge - count : edge;
    const column = at % columns;
    const row = (at - column) / columns;
    const a = field[at]!;
    const b = field[vertical ? at + columns : at + 1]!;
    const t = clamp((EDGE - a) / (b - a || 1), 0, 1);
    out.x = (column + (vertical ? 0 : t)) * cell - margin;
    out.y = (row + (vertical ? t : 0)) * cell - margin;
  };

  return (drops: readonly InkDrop[]): { outline: Path2D; dots: Path2D } => {
    const path = new Path2D();
    const dots = new Path2D();
    let left = columns;
    let right = 0;
    let top = rows;
    let bottom = 0;
    field.fill(0);

    for (const { x, y, r } of drops) {
      if (r < 0.4) continue;
      // Finer than the grid can show.
      if (r < cell * 0.9) {
        dots.moveTo(x + r, y);
        dots.arc(x, y, r, 0, Math.PI * 2);
      }
      const reach = r * 2;
      const gx = (x + margin) / cell;
      const gy = (y + margin) / cell;
      const wide = reach / cell;
      const x0 = Math.max(1, Math.ceil(gx - wide));
      const x1 = Math.min(columns - 2, Math.floor(gx + wide));
      const y0 = Math.max(1, Math.ceil(gy - wide));
      const y1 = Math.min(rows - 2, Math.floor(gy + wide));
      if (x0 > x1 || y0 > y1) continue;
      left = Math.min(left, x0);
      right = Math.max(right, x1);
      top = Math.min(top, y0);
      bottom = Math.max(bottom, y1);
      for (let row = y0; row <= y1; row += 1) {
        for (let column = x0; column <= x1; column += 1) {
          const near = 1 - ((column - gx) ** 2 + (row - gy) ** 2) / (wide * wide);
          if (near > 0) field[row * columns + column]! += near * near;
        }
      }
    }

    for (let row = top - 1; row <= bottom; row += 1) {
      for (let column = left - 1; column <= right; column += 1) {
        const at = row * columns + column;
        const a = field[at]! > EDGE;
        const b = field[at + 1]! > EDGE;
        const c = field[at + columns + 1]! > EDGE;
        const d = field[at + columns]! > EDGE;
        const kind = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
        if (kind === 0 || kind === 15) continue;
        const up = at;
        const down = at + columns;
        const west = at + count;
        const east = at + 1 + count;
        // Always with the ink on the same hand, so the pieces join head to tail.
        if (kind === 1) link(down, west);
        else if (kind === 2) link(east, down);
        else if (kind === 3) link(east, west);
        else if (kind === 4) link(up, east);
        else if (kind === 5) {
          link(up, west);
          link(down, east);
        } else if (kind === 6) link(up, down);
        else if (kind === 7) link(up, west);
        else if (kind === 8) link(west, up);
        else if (kind === 9) link(down, up);
        else if (kind === 10) {
          link(west, down);
          link(east, up);
        } else if (kind === 11) link(east, up);
        else if (kind === 12) link(west, east);
        else if (kind === 13) link(down, east);
        else link(west, down);
      }
    }

    const from = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    for (const start of starts) {
      if (next[start] === -1) continue;
      crossing(start, from);
      let edge = next[start]!;
      next[start] = -1;
      crossing(edge, to);
      const startX = from.x;
      const startY = from.y;
      const firstX = (from.x + to.x) / 2;
      const firstY = (from.y + to.y) / 2;
      path.moveTo(firstX, firstY);
      // Curves from middle to middle, with the crossings as handles: no corner survives.
      while (next[edge] !== -1) {
        from.x = to.x;
        from.y = to.y;
        const following = next[edge]!;
        next[edge] = -1;
        edge = following;
        if (edge === start) break;
        crossing(edge, to);
        path.quadraticCurveTo(from.x, from.y, (from.x + to.x) / 2, (from.y + to.y) / 2);
        if (next[edge] === -1) break;
      }
      if (edge === start) {
        path.quadraticCurveTo(from.x, from.y, (from.x + startX) / 2, (from.y + startY) / 2);
      }
      path.quadraticCurveTo(startX, startY, firstX, firstY);
      path.closePath();
    }
    starts.length = 0;
    return { outline: path, dots };
  };
}

export type Rgb = [number, number, number];

const NOISE_SIZE = 128;

/** Smooth noise that tiles, 0–1: several octaves of a random lattice. */
function createNoise(): Float32Array {
  const random = seededRandom(41);
  const noise = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  let total = 0;
  for (const [step, weight] of [
    [16, 0.3],
    [6.4, 0.3],
    [2.56, 0.25],
    [1, 0.25],
  ] as const) {
    total += weight;
    const size = Math.round(NOISE_SIZE / step);
    const lattice = Float32Array.from({ length: size * size }, random);
    for (let y = 0; y < NOISE_SIZE; y += 1) {
      for (let x = 0; x < NOISE_SIZE; x += 1) {
        const lx = (x * size) / NOISE_SIZE;
        const ly = (y * size) / NOISE_SIZE;
        const x0 = Math.floor(lx);
        const y0 = Math.floor(ly);
        const fx = lx - x0;
        const fy = ly - y0;
        const x1 = (x0 + 1) % size;
        const y1 = (y0 + 1) % size;
        const upper = lattice[y0 * size + x0]! * (1 - fx) + lattice[y0 * size + x1]! * fx;
        const lower = lattice[y1 * size + x0]! * (1 - fx) + lattice[y1 * size + x1]! * fx;
        noise[y * NOISE_SIZE + x]! += (upper * (1 - fy) + lower * fy) * weight;
      }
    }
  }
  return noise.map((value) => value / total);
}

/** The ink that soaked into the paper: feathered edges, a darker rim, slowly drying out. */
export function createInkStain(width: number, height: number, cell: number) {
  const columns = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const ctx = canvas.getContext("2d");
  const image = ctx?.createImageData(columns, rows);
  /** How deep inside the stroke a cell lies: 0 outside, 1 in the middle. */
  const body = new Float32Array(columns * rows);
  /** 1 when fresh, 0 when gone. */
  const life = new Float32Array(columns * rows);
  const noise = createNoise();
  /** How far the brush has come, so its bristle marks run on from stroke to stroke. */
  let run = 0;

  return {
    canvas,
    columns,
    rows,
    /** Soaks a tapering stroke from `a` to `b`. `load` below 1 leaves a dry, broken line. */
    soak(a: InkDrop, b: InkDrop, load: number) {
      const ax = a.x / cell;
      const ay = a.y / cell;
      const dx = b.x / cell - ax;
      const dy = b.y / cell - ay;
      const length = dx * dx + dy * dy;
      const most = (Math.max(a.r, b.r) * 1.35) / cell + 1;
      const x0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - most));
      const x1 = Math.min(columns - 1, Math.ceil(Math.max(ax, ax + dx) + most));
      const y0 = Math.max(0, Math.floor(Math.min(ay, ay + dy) - most));
      const y1 = Math.min(rows - 1, Math.ceil(Math.max(ay, ay + dy) + most));
      const distance = Math.sqrt(length);
      const sideX = distance > 0 ? -dy / distance : 0;
      const sideY = distance > 0 ? dx / distance : 0;
      const dryness = 1 - load;
      for (let y = y0; y <= y1; y += 1) {
        for (let x = x0; x <= x1; x += 1) {
          const t = length > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / length, 0, 1) : 0;
          const radius = ((a.r + (b.r - a.r) * t) * 1.35) / cell + 0.5;
          const far = Math.hypot(x - ax - dx * t, y - ay - dy * t) / radius;
          if (far >= 1) continue;
          const at = y * columns + x;
          let deep = (1 - far) * (1 - dryness * 0.4);
          if (dryness > 0) {
            // Long thin streaks: noise stretched along the stroke, one line per bristle.
            const across = ((x - ax) * sideX + (y - ay) * sideY) / radius;
            const line = Math.floor((across + 1) * 21) * NOISE_SIZE;
            const along = Math.floor((run + t * distance) * 0.11) % NOISE_SIZE;
            deep *=
              1 - clamp((noise[line + along]! - 0.66 + dryness * 0.5) * 7, 0, 0.92) * (0.35 + far);
          }
          if (deep > body[at]! * life[at]!) {
            body[at] = Math.max(deep, body[at]! * life[at]!);
            life[at] = 1;
          } else life[at] = Math.min(1, life[at]! + deep * 0.2);
        }
      }
      run += distance;
    },
    dry(loss: number) {
      for (let i = 0; i < life.length; i += 1) {
        const left = life[i]!;
        if (left > 0) life[i] = left > loss ? left - loss : 0;
      }
    },
    paint(ink: Rgb, tint: Rgb) {
      if (!ctx || !image) return;
      const { data } = image;
      let at = 0;
      for (let y = 0; y < rows; y += 1) {
        const line = (y % NOISE_SIZE) * NOISE_SIZE;
        for (let x = 0; x < columns; x += 1, at += 1) {
          const pixel = at * 4;
          const left = life[at]!;
          if (left <= 0) {
            data[pixel + 3] = 0;
            continue;
          }
          const grain = noise[line + (x % NOISE_SIZE)]!;
          // The paper's grain decides how far the edge creeps.
          const edge = (body[at]! - grain * 0.4 + 0.02) * 5;
          if (edge <= 0) {
            data[pixel + 3] = 0;
            continue;
          }
          const inside = Math.min(edge, 1);
          // Pigment is pushed outwards while it dries and stays there longest.
          const rim = edge < 2.6 ? 1 - Math.abs(edge - 1.3) / 1.3 : 0;
          const wet = left * left;
          const strength =
            inside *
            (wet * 0.56 + left * 0.3 * (0.55 + grain * 0.9) + Math.max(rim, 0) * left * 0.2);
          const cool = 1 - wet;
          data[pixel] = ink[0] + (tint[0] - ink[0]) * cool;
          data[pixel + 1] = ink[1] + (tint[1] - ink[1]) * cool;
          data[pixel + 2] = ink[2] + (tint[2] - ink[2]) * cool;
          data[pixel + 3] = Math.min(strength, 1) * 255;
        }
      }
      ctx.putImageData(image, 0, 0);
    },
  };
}

/** A tile of paper: faint clouds, grain and a few short fibres, to lay over any paper colour. */
export function createPaperTile(): string {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  // Kept off the graphics card: `toDataURL` would wait a fifth of a second for it.
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return "none";
  const random = seededRandom(7);
  const noise = createNoise();
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i += 1) {
    const x = (i % size) >> 1;
    const y = Math.floor(i / size) >> 1;
    const cloud = noise[y * NOISE_SIZE + x]! - 0.5;
    const grain = random() - 0.5;
    const value = cloud * 0.5 + grain * 0.5;
    image.data[i * 4] = value > 0 ? 255 : 92;
    image.data[i * 4 + 1] = value > 0 ? 252 : 66;
    image.data[i * 4 + 2] = value > 0 ? 244 : 36;
    image.data[i * 4 + 3] = Math.abs(value) * 62;
  }
  ctx.putImageData(image, 0, 0);
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 46; i += 1) {
    const x = 14 + random() * (size - 28);
    const y = 14 + random() * (size - 28);
    const angle = random() * Math.PI;
    const length = 4 + random() * 9;
    ctx.strokeStyle = i % 3 === 0 ? "rgba(110,78,42,.16)" : "rgba(255,255,255,.3)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(angle) * length * 0.5 + random() * 4,
      y + Math.sin(angle) * length * 0.5 + random() * 4,
      x + Math.cos(angle) * length,
      y + Math.sin(angle) * length,
    );
    ctx.stroke();
  }
  return `url(${canvas.toDataURL()})`;
}
