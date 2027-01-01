import { clamp, type Point } from "../core/utils";

/** Everything is in pixels from the middle of the box. */
export interface CatchMeSize {
  width: number;
  height: number;
  bodyWidth: number;
  bodyHeight: number;
}

export interface CatchMeBody extends Point {
  vx: number;
  vy: number;
  target: Point;
  /** Stretch along the direction of travel, on its own spring so it wobbles after a stop. */
  stretch: number;
  stretchSpeed: number;
  angle: number;
}

export const newBody = (at: Point): CatchMeBody => ({
  ...at,
  vx: 0,
  vy: 0,
  target: at,
  stretch: 0,
  stretchSpeed: 0,
  angle: 0,
});

/** How far the middle of the body may go from the middle of the box. */
export function roam({ width, height, bodyWidth, bodyHeight }: CatchMeSize): Point {
  const margin = Math.min(width, height) * 0.03;
  return {
    x: Math.max(0, (width - bodyWidth) / 2 - margin),
    y: Math.max(0, (height - bodyHeight * 1.12) / 2 - margin),
  };
}

/** Distance from a point to the edge of the body; 0 inside it. */
export function gapTo(point: Point, body: Point, { bodyWidth, bodyHeight }: CatchMeSize): number {
  const x = Math.max(0, Math.abs(point.x - body.x) - bodyWidth / 2);
  const y = Math.max(0, Math.abs(point.y - body.y) - bodyHeight / 2);
  return Math.hypot(x, y);
}

/** How close the straight way from `from` to `to` passes by `point`. */
function wayPast(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const along = ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1);
  const at = clamp(along, 0, 1);
  return Math.hypot(from.x + dx * at - point.x, from.y + dy * at - point.y);
}

/** Picks the best of a few random places: far from the pointer and not straight past it. */
export function chooseSpot(
  body: Point,
  threat: Point,
  size: CatchMeSize,
  tired: number,
  random: () => number,
): Point {
  const limit = roam(size);
  const longest = Math.hypot(size.width, size.height) * (0.75 - 0.45 * tired);
  let best: Point = body;
  let bestScore = -Infinity;
  for (let at = 0; at < 18; at += 1) {
    const spot = { x: (random() * 2 - 1) * limit.x, y: (random() * 2 - 1) * limit.y };
    const travel = Math.hypot(spot.x - body.x, spot.y - body.y);
    const score =
      Math.hypot(spot.x - threat.x, spot.y - threat.y) +
      Math.min(0, wayPast(threat, body, spot) - size.bodyHeight) * 1.6 -
      Math.max(0, travel - longest) * 2 -
      Math.max(0, size.bodyWidth * 0.9 - travel) * 2;
    if (score > bestScore) {
      best = spot;
      bestScore = score;
    }
  }
  return best;
}

/** One 60th of a second. Tired legs pull less, so it arrives later and softer. */
export function moveBody(body: CatchMeBody, tired: number, limit: Point): void {
  const pull = 0.1 * (1 - 0.6 * tired);
  body.vx = (body.vx + (body.target.x - body.x) * pull) * 0.79;
  body.vy = (body.vy + (body.target.y - body.y) * pull) * 0.79;
  body.x += body.vx;
  body.y += body.vy;
  // The spring swings past its target; at the walls that becomes a small bounce.
  if (Math.abs(body.x) > limit.x) {
    body.x = Math.sign(body.x) * limit.x;
    body.vx *= -0.3;
  }
  if (Math.abs(body.y) > limit.y) {
    body.y = Math.sign(body.y) * limit.y;
    body.vy *= -0.3;
  }
  const speed = Math.hypot(body.vx, body.vy);
  if (speed > 1.5) body.angle = Math.atan2(body.vy, body.vx);
  const wanted = Math.min(0.34, speed / 75);
  body.stretchSpeed = (body.stretchSpeed + (wanted - body.stretch) * 0.24) * 0.8;
  body.stretch += body.stretchSpeed;
}

export const isResting = (body: CatchMeBody): boolean =>
  Math.hypot(body.vx, body.vy) + Math.abs(body.stretchSpeed) * 20 < 0.06 &&
  Math.abs(body.stretch) < 0.004 &&
  Math.hypot(body.target.x - body.x, body.target.y - body.y) < 0.4;

/** The jelly part of the movement as a CSS transform; the position is set elsewhere. */
export function jellyTransform({ stretch, angle, vx }: CatchMeBody): string {
  const long = (1 + stretch).toFixed(3);
  const thin = (1 - stretch * 0.62).toFixed(3);
  const lean = clamp(vx * 0.35, -11, 11).toFixed(2);
  return `rotate(${lean}deg) rotate(${angle.toFixed(3)}rad) scale(${long}, ${thin}) rotate(${(-angle).toFixed(3)}rad)`;
}
