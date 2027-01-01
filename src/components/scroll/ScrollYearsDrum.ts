import type { CSSProperties } from "react";
import { smooth } from "../core/scroll";
import { clamp } from "../core/utils";

/** Angle from one label to the next, and the drum's radius in ems of the label. */
const STEP = 0.55;
const RADIUS = 1.98;
/** Labels further away than this are on the back of the drum. */
export const REACH = 2.4;

/** Lines of colour a label is filled with, and how far they run apart. */
const LINES = 10;
const LAG = 1.25;

/** Place on the drum of a label that is `offset` steps below the middle. */
export function labelStyle(offset: number): CSSProperties {
  const angle = clamp(offset, -REACH, REACH) * STEP;
  const shown = Math.abs(offset) < REACH;
  return {
    transform: `translate3d(0, ${(Math.sin(angle) * RADIUS).toFixed(3)}em, ${((Math.cos(angle) - 1) * RADIUS).toFixed(3)}em) rotateX(${(-angle).toFixed(4)}rad)`,
    // Seen edge-on a label is only a row of crumbs, so it fades before that.
    opacity: clamp((Math.cos(angle) - 0.4) * 1.67, 0, 1).toFixed(3),
    visibility: shown ? "visible" : "hidden",
  };
}

/**
 * The colour arrives as lines that run in from the left, one after the other, and leaves the
 * same way, so a label is written on its way to the middle and wiped on its way out.
 */
export function inkStyle(offset: number): CSSProperties {
  const near = smooth(1 - Math.abs(offset), 0.06, 0.94);
  if (near >= 1) return { clipPath: "none", visibility: "visible" };
  if (near <= 0) return { clipPath: "inset(50%)", visibility: "hidden" };
  const leaving = offset < 0;
  const right: string[] = [];
  const left: string[] = [];
  for (let line = 0; line < LINES; line += 1) {
    const turn = line / (LINES - 1);
    const part = clamp(near * (1 + LAG) - LAG * (leaving ? 1 - turn : turn), 0, 1);
    // A little beyond the box: outlines and accents stick out of it.
    const from = (leaving ? 1 - part : 0) * 104 - 2;
    const to = (leaving ? 1 : part) * 104 - 2;
    const top = line ? 6 + (line * 88) / LINES : -25;
    const bottom = line < LINES - 1 ? 6 + ((line + 1) * 88) / LINES : 125;
    right.push(`${to.toFixed(1)}% ${top.toFixed(1)}%,${to.toFixed(1)}% ${bottom.toFixed(1)}%`);
    left.unshift(
      `${from.toFixed(1)}% ${bottom.toFixed(1)}%,${from.toFixed(1)}% ${top.toFixed(1)}%`,
    );
  }
  return { clipPath: `polygon(${right.join(",")},${left.join(",")})`, visibility: "visible" };
}

export function noteStyle(offset: number): CSSProperties {
  const near = smooth(1 - Math.abs(offset), 0.45, 1);
  return {
    opacity: near.toFixed(3),
    transform: `translate3d(0, ${(clamp(offset, -1, 1) * 2.4).toFixed(3)}em, 0)`,
    visibility: near > 0 ? "visible" : "hidden",
  };
}

export const rulerStyle = (position: number): CSSProperties => ({
  transform: `translate3d(0, ${(-position * 100).toFixed(2)}%, 0)`,
});
