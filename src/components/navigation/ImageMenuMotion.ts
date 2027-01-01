import { clamp, type Point } from "../core/utils";

/** Lean of the picture while it rests, in radians. */
const REST_LEAN = -0.06;

export interface FollowState {
  x: number;
  y: number;
  lean: number;
  skew: number;
  /** False until the picture has a place, so the first one is taken without travelling. */
  placed: boolean;
}

export const newFollowState = (): FollowState => ({
  x: 0,
  y: 0,
  lean: REST_LEAN,
  skew: 0,
  placed: false,
});

/** Moves the picture towards `target` and leans it into its speed. Returns false once it is at rest. */
export function follow(state: FollowState, target: Point): boolean {
  if (!state.placed) {
    place(state, target);
    return true;
  }
  const vx = (target.x - state.x) * 0.11;
  const vy = (target.y - state.y) * 0.11;
  state.x += vx;
  state.y += vy;
  const lean = clamp(vx * 0.016, -0.3, 0.3) + REST_LEAN;
  const skew = clamp(vx * 0.012, -0.24, 0.24);
  const moving =
    Math.abs(vx) + Math.abs(vy) > 0.02 ||
    Math.abs(lean - state.lean) + Math.abs(skew - state.skew) > 0.0005;
  state.lean += (lean - state.lean) * 0.14;
  state.skew += (skew - state.skew) * 0.14;
  return moving;
}

export function place(state: FollowState, target: Point): void {
  state.x = target.x;
  state.y = target.y;
  state.lean = REST_LEAN;
  state.skew = 0;
  state.placed = true;
}

/** Puts the picture on screen and clips the filled words to exactly the same four corners. */
export function paintFollow(
  state: FollowState,
  frame: HTMLElement,
  solid: HTMLElement,
  width: number,
  height: number,
): void {
  const cos = Math.cos(state.lean);
  const sin = Math.sin(state.lean);
  const slant = Math.tan(state.skew);
  // rotate(lean) * skewX(skew)
  const c = cos * slant - sin;
  const d = sin * slant + cos;
  frame.style.transform = `matrix(${cos.toFixed(4)},${sin.toFixed(4)},${c.toFixed(4)},${d.toFixed(4)},${state.x.toFixed(2)},${state.y.toFixed(2)})`;
  const corner = (sx: number, sy: number) => {
    const x = (sx * width) / 2;
    const y = (sy * height) / 2;
    return `${(state.x + cos * x + c * y).toFixed(1)}px ${(state.y + sin * x + d * y).toFixed(1)}px`;
  };
  solid.style.clipPath = `polygon(${corner(-1, -1)},${corner(1, -1)},${corner(1, 1)},${corner(-1, 1)})`;
}
