import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ForwardedRef,
  type MutableRefObject,
  type RefCallback,
} from "react";

/** useLayoutEffect in the browser, useEffect on the server (no SSR warning). */
export const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Keeps the latest value in a ref so long-running loops and event listeners can
 * read current props without being torn down and rebuilt on every render.
 */
export function useLatest<T>(value: T): MutableRefObject<T> {
  const ref = useRef(value);
  useIsomorphicLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  if (query.addEventListener) {
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }
  // Safari < 14
  query.addListener(onChange);
  return () => query.removeListener(onChange);
}

function readReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** `true` when the user asked the OS for less motion. Always `false` during SSR. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    readReducedMotion,
    () => false,
  );
}

/** Resolves `paused` + `respectReducedMotion` into the single flag loops care about. */
export function useMotionPaused(
  paused: boolean | undefined,
  respectReducedMotion: boolean | undefined,
): boolean {
  const reduced = usePrefersReducedMotion();
  return Boolean(paused) || (respectReducedMotion !== false && reduced);
}

/** Combines an internal ref with the one a parent passed through forwardRef. */
export function useMergedRef<T>(
  internal: MutableRefObject<T | null>,
  forwarded: ForwardedRef<T>,
): RefCallback<T> {
  return useCallback(
    (node: T | null) => {
      internal.current = node;
      if (typeof forwarded === "function") forwarded(node);
      else if (forwarded) forwarded.current = node;
    },
    [internal, forwarded],
  );
}
