import { clamp, type Point } from "../core/utils";

/** Marks a button that is filling or full. */
export const ON = "data-mxac-ripple-button-on";
const JUMP = "data-mxac-ripple-button-jump";

/** Points are in percent of the button. */
export const CENTER: Point = { x: 50, y: 50 };

/**
 * Radius that covers the whole button from a point, in the unit `circle()` percentages use
 * (diagonal / √2). Percentages keep a filled button filled while it is being resized.
 */
export function coverRadius(button: HTMLElement, { x, y }: Point): number {
  const width = Math.max(1, button.offsetWidth);
  const height = Math.max(1, button.offsetHeight);
  const farX = (Math.max(x, 100 - x) / 100) * width;
  const farY = (Math.max(y, 100 - y) / 100) * height;
  return (Math.hypot(farX, farY) / (Math.hypot(width, height) / Math.SQRT2)) * 100;
}

function setCircle(button: HTMLElement, { x, y }: Point, radius: number): void {
  button.style.setProperty("--mxac-ripple-button-x", `${x.toFixed(2)}%`);
  button.style.setProperty("--mxac-ripple-button-y", `${y.toFixed(2)}%`);
  button.style.setProperty("--mxac-ripple-button-r", `${radius.toFixed(2)}%`);
}

/** Moves the circle without a transition, so the next `setCircle` animates from here. */
function jumpCircle(button: HTMLElement, at: Point, radius: number): void {
  button.setAttribute(JUMP, "");
  setCircle(button, at, radius);
  button.getBoundingClientRect();
  // Reading the computed style is what commits the jump before transitions come back.
  readCircle(button);
  button.removeAttribute(JUMP);
}

export function readCircle(button: HTMLElement): Point & { radius: number } {
  const fill = button.querySelector(".mxac-ripple-button-fill");
  const match = fill
    ? /circle\(([\d.e+-]+)% at ([\d.e+-]+)% ([\d.e+-]+)%/.exec(getComputedStyle(fill).clipPath)
    : null;
  return match
    ? { radius: Number(match[1]), x: Number(match[2]), y: Number(match[3]) }
    : { radius: 0, ...CENTER };
}

export function fillFrom(button: HTMLElement, at: Point): void {
  // A ripple that is still closing turns round instead of starting over.
  if (readCircle(button).radius < 1) jumpCircle(button, at, 0);
  button.setAttribute(ON, "");
  setCircle(button, at, coverRadius(button, at) + 2);
}

export function drainTo(button: HTMLElement, at: Point): void {
  const now = readCircle(button);
  // Once the button is full its circle can be swapped unseen for one around the exit point.
  // Before that it glides there while it shrinks.
  if (now.radius >= coverRadius(button, now) - 0.5) {
    jumpCircle(button, at, coverRadius(button, at));
  }
  button.removeAttribute(ON);
  setCircle(button, at, 0);
}

export function pointIn(button: HTMLElement, event: { clientX: number; clientY: number }): Point {
  const rect = button.getBoundingClientRect();
  return {
    x: clamp(((event.clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100),
    y: clamp(((event.clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100),
  };
}
