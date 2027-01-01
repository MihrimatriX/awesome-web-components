import { seededRandom } from "../core/utils";

/** Modules per side, as in a small real code. */
const SIZE = 25;
/** Top left corners of the three big position squares. */
const FINDERS = [
  [0, 0],
  [SIZE - 7, 0],
  [0, SIZE - 7],
] as const;

export interface QrPattern {
  /** Lines through the middle of neighbouring modules; stroke them with round ends. */
  modules: string;
  /** Outer rings of the position squares, as centre lines of a stroke one module wide. */
  rings: Array<{ x: number; y: number; size: number; radius: number }>;
  /** Filled squares inside the rings. */
  cores: Array<{ x: number; y: number; size: number; radius: number }>;
}

/** Random modules laid out like a QR code. It holds no data, so no reader accepts it. */
export function qrPattern(seed: number): QrPattern {
  const random = seededRandom(seed);
  const reserved = (x: number, y: number) =>
    FINDERS.some(([fx, fy]) => x >= fx - 1 && x < fx + 8 && y >= fy - 1 && y < fy + 8) ||
    (Math.abs(x - 18) <= 3 && Math.abs(y - 18) <= 3);

  const grid = Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (_, x) => {
      const dark = random() < 0.5;
      if (reserved(x, y)) return false;
      // The dotted timing lines between the position squares.
      if (x === 6 || y === 6) return (x + y) % 2 === 0;
      return dark;
    }),
  );
  const isDark = (x: number, y: number) => grid[y]?.[x] ?? false;

  let modules = "";
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (!isDark(x, y)) continue;
      const start = `M${x + 0.5} ${y + 0.5}`;
      let right = 0;
      while (!isDark(x - 1, y) && isDark(x + right + 1, y)) right += 1;
      let down = 0;
      while (!isDark(x, y - 1) && isDark(x, y + down + 1)) down += 1;
      if (right) modules += `${start}h${right}`;
      if (down) modules += `${start}v${down}`;
      const alone =
        !isDark(x - 1, y) && !isDark(x + 1, y) && !isDark(x, y - 1) && !isDark(x, y + 1);
      if (alone) modules += `${start}h0`;
    }
  }

  return {
    modules,
    rings: [
      ...FINDERS.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5, size: 6, radius: 1.7 })),
      { x: 16.5, y: 16.5, size: 4, radius: 1.1 },
    ],
    cores: [
      ...FINDERS.map(([x, y]) => ({ x: x + 2, y: y + 2, size: 3, radius: 0.85 })),
      { x: 18, y: 18, size: 1, radius: 0.5 },
    ],
  };
}
