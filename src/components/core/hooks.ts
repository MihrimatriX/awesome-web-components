import { type RefObject, useLayoutEffect, useRef, useSyncExternalStore } from "react";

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
