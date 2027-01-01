import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { useLatest, useVisibleLoop } from "../core/hooks";
import { observeResize } from "../core/observe";
import { clamp } from "../core/utils";

/** Everything a lens needs to draw itself. Positions are 0–1 across the stage. */
export interface LensState {
  x: number;
  y: number;
  /** Velocity per step, as a share of the stage's shorter side. */
  vx: number;
  vy: number;
  /** Grows from 1 while the pointer is held down. */
  press: number;
  /** Steps since the lens last moved noticeably. */
  rest: number;
}

export interface LensOptions {
  moving: boolean;
  /** With reduced motion the lens still answers the pointer, just without gliding. */
  jump: boolean;
  /** Pace of the automatic tour; following the pointer is never slowed down. */
  speed: number;
  /** Changes with everything that moves the words or the picture under the lens. */
  layout: string;
  paint: (lens: LensState) => void;
}

const PRESS_SCALE = 1.3;
const FOLLOW = 0.17;
const TRAVEL_STEPS = 62;
const DWELL_STEPS = 74;
/** Steps to wait after the pointer left before the tour goes on. */
const IDLE_STEPS = 90;
const STILL = 0.0006;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

interface Spot {
  x: number;
  y: number;
}

/** Places worth looking at: two or three in every `[data-word]`, in reading order. */
function tourSpots(stage: HTMLElement): Spot[] {
  const box = stage.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return [];
  // The first copy of the headline is enough: the lens shows the same words.
  const line = stage.querySelector("[data-word]")?.parentElement;
  const spots: Spot[] = [];
  for (const word of line?.querySelectorAll("[data-word]") ?? []) {
    const rect = word.getBoundingClientRect();
    const count = rect.width > rect.height * 2.4 ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      const along = 0.2 + (0.6 * i) / (count - 1);
      spots.push({
        x: (rect.left - box.left + rect.width * along) / box.width,
        y: (rect.top - box.top + rect.height / 2) / box.height,
      });
    }
  }
  return spots;
}

/** Width and height of the stage over its shorter side. */
function proportions({ clientWidth, clientHeight }: HTMLElement) {
  const short = Math.max(1, Math.min(clientWidth, clientHeight));
  return { wide: clientWidth / short, high: clientHeight / short };
}

/**
 * Moves a lens over the words of a headline: from letter to letter on its own, or after the
 * pointer. `paint` writes the result to the DOM. Used by `FocusText` and `GooText`.
 */
export function useLens(stageRef: RefObject<HTMLElement | null>, options: LensOptions): void {
  const live = useLatest(options);
  const run = useRef({
    lens: { x: 0.3, y: 0.5, vx: 0, vy: 0, press: 1, rest: 999 } as LensState,
    from: { x: 0.3, y: 0.5 },
    to: { x: 0.3, y: 0.5 },
    spot: 0,
    /** Steps since the current leg of the tour began. */
    leg: TRAVEL_STEPS,
    /** Steps left before the tour goes on; Infinity while a pointer is here. */
    hold: 0,
    pressed: false,
    wide: 1,
    high: 1,
  });

  const nextLeg = (stage: HTMLElement) => {
    const state = run.current;
    const spots = tourSpots(stage);
    if (spots.length === 0) return;
    Object.assign(state, proportions(stage));
    state.spot = (state.spot + 1) % spots.length;
    state.from = { x: state.lens.x, y: state.lens.y };
    state.to = spots[state.spot] as Spot;
    state.leg = 0;
  };

  // The server cannot know where the words are, so the lens takes its place before the first
  // paint, and again when a new text or box size puts them elsewhere.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see `layout`
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const state = run.current;
    const settle = () => {
      const spots = tourSpots(stage);
      const spot = spots[state.spot % Math.max(1, spots.length)];
      Object.assign(state, proportions(stage));
      if (spot && state.hold === 0) {
        state.to = spot;
        if (state.leg >= TRAVEL_STEPS) {
          state.lens.x = spot.x;
          state.lens.y = spot.y;
        }
      }
      live.current.paint(state.lens);
    };
    settle();
    return observeResize(stage, settle);
  }, [stageRef, live, options.layout]);

  const step = () => {
    const stage = stageRef.current;
    const state = run.current;
    const { lens } = state;
    if (!stage) return;
    const before = { x: lens.x, y: lens.y };

    if (state.hold > 0) {
      state.hold -= 1;
      lens.x += (state.to.x - lens.x) * FOLLOW;
      lens.y += (state.to.y - lens.y) * FOLLOW;
      if (state.hold <= 0) nextLeg(stage);
    } else {
      state.leg += live.current.speed;
      if (state.leg > TRAVEL_STEPS + DWELL_STEPS) nextLeg(stage);
      const t = easeInOut(clamp(state.leg / TRAVEL_STEPS, 0, 1));
      lens.x = state.from.x + (state.to.x - state.from.x) * t;
      lens.y = state.from.y + (state.to.y - state.from.y) * t;
    }

    const grow = ((state.pressed ? PRESS_SCALE : 1) - lens.press) * 0.16;
    lens.press = Math.abs(grow) < 0.0005 ? (state.pressed ? PRESS_SCALE : 1) : lens.press + grow;
    lens.vx = (lens.x - before.x) * state.wide;
    lens.vy = (lens.y - before.y) * state.high;
    const still = Math.hypot(lens.vx, lens.vy) < STILL && Math.abs(grow) < 0.0005;
    lens.rest = still ? lens.rest + 1 : 0;
    // Long after everything settled there is nothing left to draw.
    if (lens.rest < 120) live.current.paint(lens);
  };
  useVisibleLoop(stageRef, step, { moving: options.moving });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const state = run.current;

    const aim = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (state.hold === 0) Object.assign(state, proportions(stage));
      state.to = {
        x: clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
        y: clamp((event.clientY - rect.top) / Math.max(1, rect.height), 0, 1),
      };
      state.hold = Number.POSITIVE_INFINITY;
      if (!live.current.jump) return;
      state.lens.x = state.to.x;
      state.lens.y = state.to.y;
      live.current.paint(state.lens);
    };
    const press = (event: PointerEvent) => {
      aim(event);
      state.pressed = event.button === 0;
    };
    const release = () => {
      state.pressed = false;
    };
    const leave = () => {
      release();
      state.hold = IDLE_STEPS;
    };

    stage.addEventListener("pointermove", aim);
    stage.addEventListener("pointerdown", press);
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      stage.removeEventListener("pointermove", aim);
      stage.removeEventListener("pointerdown", press);
      stage.removeEventListener("pointerup", release);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, [stageRef, live]);
}
