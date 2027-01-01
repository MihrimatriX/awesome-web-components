import { type RefObject, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { type Loop, runLoop } from "./loop";
import { observeVisibility } from "./observe";

/**
 * Keeps the latest value in a ref so long-running loops and event listeners can
 * read current props without being torn down and rebuilt on every render.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const readReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;

/** `true` when the user asked the OS for less motion. Always `false` during SSR. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false);
}

/** Resolves `paused` + `respectReducedMotion` into the single flag loops care about. */
export function useMotionPaused(paused?: boolean, respectReducedMotion?: boolean): boolean {
  const reduced = usePrefersReducedMotion();
  return Boolean(paused) || (respectReducedMotion !== false && reduced);
}

export interface VisibleLoopOptions {
  /** False while paused or with reduced motion: the loop then requests no frames. */
  moving: boolean;
  /** Steps-per-second multiplier, read every frame. @default 1 */
  speed?: number;
  /** Steps to run before the first frame, so a still component shows a finished picture. */
  warmup?: number;
}

/**
 * Runs `step` 60 times a second while `ref` is on screen, for components that animate DOM
 * nodes from JavaScript (canvas ones use `CanvasHost`). Write to the nodes directly in
 * `step`; setting React state there would render on every frame.
 *
 * Point `ref` at an element inside the component, not at its root: an element can only
 * have one visibility listener and the root already has one.
 */
export function useVisibleLoop(
  ref: RefObject<Element | null>,
  step: () => void,
  { moving, speed = 1, warmup = 0 }: VisibleLoopOptions,
): void {
  const live = useLatest({ step, moving, speed });
  const loopRef = useRef<Loop | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: warmup only matters for the first frame
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    let visible = false;
    const loop = runLoop(() => live.current.step(), {
      isActive: () => visible && live.current.moving,
      speed: () => live.current.speed,
      warmup,
    });
    loopRef.current = loop;
    const stopVisibility = observeVisibility(element, (isVisible) => {
      visible = isVisible;
      if (visible) loop.wake();
    });

    return () => {
      stopVisibility();
      loop.stop();
      loopRef.current = null;
    };
  }, [ref, live]);

  // The loop sleeps while paused, so tell it when it may run again.
  useEffect(() => {
    if (moving) loopRef.current?.wake();
  }, [moving]);
}

export interface DemoTimerOptions {
  /** Pass `autoPlay && !used && !stopped`: the demo ends for good once someone interacts. */
  playing: boolean;
  everyMs: number;
  /** Wait before the first step. @default everyMs */
  firstMs?: number;
}

/**
 * Calls `next` at a steady beat while `ref` is on screen in a visible tab: the automatic
 * demo of a component that nobody has touched yet.
 */
export function useDemoTimer(
  ref: RefObject<Element | null>,
  next: () => void,
  { playing, everyMs, firstMs = everyMs }: DemoTimerOptions,
): void {
  const live = useLatest(next);

  useEffect(() => {
    if (!playing) return undefined;
    let timer = setTimeout(function beat() {
      const element = ref.current;
      if (element && !document.hidden && !element.closest("[data-mxac-offscreen]")) live.current();
      timer = setTimeout(beat, everyMs);
    }, firstMs);
    return () => clearTimeout(timer);
  }, [ref, live, playing, everyMs, firstMs]);
}
