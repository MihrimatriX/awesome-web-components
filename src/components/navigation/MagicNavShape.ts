import { clamp } from "../core/utils";

/** All lengths are in units of a sixteenth of the bar's font size. */
export const UNITS_PER_EM = 16;
/** Distance between two items. */
export const PITCH = 78;
export const BAR_HEIGHT = 80;
/** Room before the first and after the last item, so the notch clears the round ends. */
const SIDE = 36;
const CORNER = 26;
export const DISC_RADIUS = 30;
const GAP = 7.5;
const NOTCH_RADIUS = DISC_RADIUS + GAP;
/** Rounding of the two lips of the notch. */
const LIP = 13;
/** Where the icons rest, and where the open one sits at rest. */
const ICON_Y = 41;
const DISC_Y = 1;
/** How far the disc leaps out of the bar on its way. */
const LEAP = 15;

export interface NavMotion {
  /** Place of the disc, in items. */
  at: number;
  speed: number;
  /** 0 in its seat, 1 at the top of the leap. */
  leap: number;
  leapSpeed: number;
}

export const restingMotion = (at: number): NavMotion => ({ at, speed: 0, leap: 0, leapSpeed: 0 });

export const barWidth = (count: number) => Math.max(1, count) * PITCH + 2 * SIDE;

const centerOf = (at: number) => SIDE + (at + 0.5) * PITCH;
const discY = (motion: NavMotion) => DISC_Y - LEAP * motion.leap;

/** One sixtieth of a second. Returns false once the disc has come to rest. */
export function stepMotion(motion: NavMotion, target: number): boolean {
  const dt = 1 / 60;
  motion.speed += ((target - motion.at) * 190 - motion.speed * 21) * dt;
  motion.at += motion.speed * dt;
  const wanted = Math.min(1, Math.abs(motion.speed) / 7);
  motion.leapSpeed += ((wanted - motion.leap) * 330 - motion.leapSpeed * 15) * dt;
  motion.leap += motion.leapSpeed * dt;

  const moving =
    Math.abs(target - motion.at) > 0.001 ||
    Math.abs(motion.speed) > 0.01 ||
    Math.abs(motion.leap) > 0.002 ||
    Math.abs(motion.leapSpeed) > 0.02;
  if (!moving) Object.assign(motion, restingMotion(target));
  return moving;
}

const n = (value: number) => value.toFixed(2);

/**
 * The bar with a round bite out of its top edge. The lip behind a moving disc is drawn out,
 * and the bite gets shallower as the disc leaps, which together read as something liquid.
 */
export function barPath(motion: NavMotion, count: number): string {
  const width = barWidth(count);
  const x = centerOf(motion.at);
  const y = discY(motion);
  const drag = Math.min(26, Math.abs(motion.speed) * 2.6);
  const lip = (trailing: boolean, room: number) =>
    LIP + (trailing ? Math.min(drag, Math.max(0, room - CORNER - 54) * 0.7) : 0);
  const left = lip(motion.speed > 0, x);
  const right = lip(motion.speed < 0, width - x);

  // A lip is a circle that touches both the top edge and the bite.
  const spread = (r: number) => Math.sqrt((NOTCH_RADIUS + r) ** 2 - (r - y) ** 2);
  const touch = (r: number) => ({
    dx: (spread(r) * NOTCH_RADIUS) / (NOTCH_RADIUS + r),
    y: y + ((r - y) * NOTCH_RADIUS) / (NOTCH_RADIUS + r),
  });
  const a = touch(left);
  const b = touch(right);
  const start = Math.max(CORNER, x - spread(left));
  const end = Math.min(width - CORNER, x + spread(right));
  const corner = `A${CORNER} ${CORNER} 0 0 1`;

  return [
    `M${CORNER} 0H${n(start)}`,
    `A${n(left)} ${n(left)} 0 0 1 ${n(x - a.dx)} ${n(a.y)}`,
    `A${NOTCH_RADIUS} ${NOTCH_RADIUS} 0 0 0 ${n(x + b.dx)} ${n(b.y)}`,
    `A${n(right)} ${n(right)} 0 0 1 ${n(end)} 0`,
    `H${width - CORNER}${corner}${width} ${CORNER}V${BAR_HEIGHT - CORNER}`,
    `${corner}${width - CORNER} ${BAR_HEIGHT}H${CORNER}`,
    `${corner}0 ${BAR_HEIGHT - CORNER}V${CORNER}${corner}${CORNER} 0Z`,
  ].join("");
}

const em = (units: number) => `${(units / UNITS_PER_EM).toFixed(4)}em`;

export function discTransform(motion: NavMotion): string {
  // Stretched a little along its way, like a drop.
  const stretch = clamp(Math.abs(motion.speed) * 0.012, 0, 0.12);
  return `translate(${em(centerOf(motion.at))}, ${em(discY(motion))}) scale(${(1 + stretch).toFixed(4)}, ${(1 - stretch * 0.7).toFixed(4)})`;
}

/** How much of an item is out of the bar: 1 when the disc is right at it. */
export function lifted(motion: NavMotion, index: number): number {
  const t = clamp(1 - Math.abs(index - motion.at) / 0.6, 0, 1);
  return t * t * (3 - 2 * t);
}

export function iconTransform(motion: NavMotion, index: number): string {
  const lift = lifted(motion, index);
  const y = ICON_Y + (discY(motion) - ICON_Y) * lift;
  return `translateY(${em(y)}) scale(${(1 + lift * 0.1).toFixed(4)})`;
}
