import { smooth } from "../core/scroll";
import { clamp } from "../core/utils";

/** Height of one section in box heights. Under 1, so the next colour always shows below. */
export const SECTION = 0.76;

/** The cloth and two thinner ones behind it, each looser than the one before. */
export const SHEETS = [
  { stiffness: 150, hang: 1, drop: 0 },
  { stiffness: 96, hang: 1.13, drop: 0.022 },
  { stiffness: 62, hang: 1.24, drop: 0.048 },
] as const;

export interface Sheet {
  /** How far the middle of the edge hangs, in box heights, and how fast that changes. */
  at: number;
  speed: number;
}

/** Depth at rest: deep while the edge is low in the box, flat by the time it reaches the top. */
function restDepth(edge: number, depth: number): number {
  return depth * smooth(edge, 0.02, 0.8);
}

/** Moves the sheets of one edge on by `deltaMs`; returns true while one still swings. */
export function swing(
  sheets: Sheet[],
  edge: number,
  /** Scroll speed in box heights per second. */
  speed: number,
  { depth, bounce, deltaMs }: { depth: number; bounce: number; deltaMs: number },
): boolean {
  const pull = clamp(speed * 0.24, -0.34, 0.34) * (depth / 0.2);
  let busy = false;
  sheets.forEach((sheet, index) => {
    const { stiffness, hang } = SHEETS[index]!;
    const goal = (restDepth(edge, depth) + pull) * hang;
    const damping = 2 * Math.sqrt(stiffness) * (1 - 0.86 * bounce);
    const steps = Math.ceil(deltaMs / 8);
    const dt = deltaMs / 1000 / Math.max(1, steps);
    for (let i = 0; i < steps; i += 1) {
      sheet.speed += ((goal - sheet.at) * stiffness - sheet.speed * damping) * dt;
      sheet.at = clamp(sheet.at + sheet.speed * dt, -0.5, 0.5);
    }
    if (Math.abs(goal - sheet.at) + Math.abs(sheet.speed) * 0.1 > 0.0006) busy = true;
  });
  return busy;
}

export function rest(sheets: Sheet[], edge: number, depth: number): void {
  sheets.forEach((sheet, index) => {
    sheet.at = restDepth(edge, depth) * SHEETS[index]!.hang;
    sheet.speed = 0;
  });
}

export const restingSheets = (edge: number, depth: number): Sheet[] => {
  const sheets = SHEETS.map(() => ({ at: 0, speed: 0 }));
  rest(sheets, edge, depth);
  return sheets;
};

/** Each section hangs a little to one side, so the edges do not look stamped. */
const lean = (index: number) => 0.5 + Math.sin(index * 2.4 + 0.5) * 0.13;
const handles = (index: number): [number, number] => {
  const middle = lean(index);
  return [Math.max(0.04, middle - 0.27), Math.min(0.96, middle + 0.27)];
};

/** The hanging edge on a 100 x 100 grid, drawn from right to left. */
function curve(index: number, edge: number, hang: number): string {
  const [a, b] = handles(index);
  const y = edge * 100;
  const low = y + (hang * 400) / 3;
  const n = (value: number) => value.toFixed(2);
  return `${n(y)}C${n(b * 100)} ${n(low)} ${n(a * 100)} ${n(low)} 0 ${n(y)}`;
}

/** One sheet of cloth: everything above its edge. The sheets close up as the edge goes flat. */
export function clothPath(index: number, edge: number, sheet: Sheet, layer: number): string {
  const drop = SHEETS[layer]!.drop * smooth(edge, 0, 0.35);
  return `M0-60H100V${curve(index, edge + drop, sheet.at)}Z`;
}

/** The stitches just above the edge. */
export const seamPath = (index: number, edge: number, sheet: Sheet) =>
  `M100 ${curve(index, edge - 0.034, sheet.at)}`;

/** Height and slope of that edge above `x` (both 0-1), for something that is printed on it. */
export function edgeAt(index: number, x: number, hang: number): { y: number; slope: number } {
  const [a, b] = handles(index);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 12; i += 1) {
    const t = (low + high) / 2;
    const at = 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
    if (at < x) low = t;
    else high = t;
  }
  const t = (low + high) / 2;
  const run = 3 * (1 - t) ** 2 * a + 6 * (1 - t) * t * (b - a) + 3 * t * t * (1 - b);
  return { y: 4 * t * (1 - t) * hang, slope: (4 * (1 - 2 * t) * hang) / Math.max(0.05, run) };
}
