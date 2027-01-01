import { clamp } from "../core/utils";

/** How hard the wheel brakes: 1 would be no braking, higher spends more time creeping at the end. */
const BRAKE = 3.3;
const WINDUP = 0.62;

export const modulo = (value: number, size: number) => ((value % size) + size) % size;

/** Picks an index by weight. Entries without a positive weight never win. */
export function pickWeighted(weights: readonly number[], random: number): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return Math.min(weights.length - 1, Math.floor(random * weights.length));
  let rest = random * total;
  let last = 0;
  for (const [index, weight] of weights.entries()) {
    if (weight <= 0) continue;
    last = index;
    rest -= weight;
    if (rest < 0) break;
  }
  return last;
}

/** Share of a segment, on both sides of a peg, in which the pointer touches that peg. */
export const contactZone = (segment: number) => Math.min(7, segment * 0.22);

/**
 * Wheel angle that puts segment `index` under the pointer. `place` (0-1) picks the spot,
 * always clear of the pegs so the result never looks undecided.
 */
export function angleFor(index: number, count: number, place: number): number {
  const segment = 360 / count;
  const free = (segment / 2 - contactZone(segment)) * 0.86;
  return -(index * segment + (place * 2 - 1) * free);
}

export interface Spin {
  index: number;
  from: number;
  /** Full turn of the braking part, in degrees; negative spins to the left. */
  travel: number;
  brakeSeconds: number;
  /** Seconds of getting going; 0 for a flick, which starts at the speed of the finger. */
  windup: number;
  /** Degrees the whole windup covers, before its `windupShare`. */
  sweep: number;
  seconds: number;
  startedAt: number;
}

/**
 * Share of `speed * WINDUP` covered while a pressed wheel gets going: it is pulled back a
 * little first and reaches exactly `speed` at the end.
 */
const windupShare = (progress: number) => 0.5533 * progress ** 3 - 0.33 * progress ** 2;

export interface SpinRequest {
  index: number;
  from: number;
  target: number;
  duration: number;
  /** Speed of a flick in degrees per second; 0 for a press. */
  flick: number;
  now: number;
}

export function planSpin({ index, from, target, duration, flick, now }: SpinRequest): Spin {
  const way = flick < 0 ? -1 : 1;
  const windup = flick ? 0 : WINDUP;
  const speed = flick ? clamp(Math.abs(flick), 260, 1500) : 250 * Math.sqrt(duration) * 1.45;
  const wanted = flick ? duration * clamp(Math.sqrt(speed / 900), 0.45, 1.1) : duration - windup;
  const ideal = (speed * wanted) / BRAKE;
  const sweep = speed * windup;
  const start = from + sweep * windupShare(1);
  // The nearest full stop on the chosen segment, but never less than a good third of a turn.
  const rest = modulo((target - start) * way, 360);
  const travel = rest + 360 * Math.max(rest < 130 ? 1 : 0, Math.round((ideal - rest) / 360));
  const brakeSeconds = clamp((travel * BRAKE) / speed, 0.8, duration * 1.25);
  return {
    index,
    from,
    travel: travel * way,
    brakeSeconds,
    windup,
    sweep,
    seconds: windup + brakeSeconds,
    startedAt: now,
  };
}

/** Wheel angle `seconds` after the start of a spin. */
export function spinAngle(spin: Spin, seconds: number): number {
  const { from, windup, sweep, travel, brakeSeconds } = spin;
  if (seconds < windup) return from + sweep * windupShare(seconds / windup);
  const progress = clamp((seconds - windup) / brakeSeconds, 0, 1);
  return from + sweep * windupShare(1) + travel * (1 - (1 - progress) ** BRAKE);
}
