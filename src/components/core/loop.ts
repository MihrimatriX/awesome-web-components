const STEP_MS = 1000 / 60;
const MAX_STEPS_PER_FRAME = 4;

export interface LoopOptions {
  /** Read every frame; while true the loop keeps its rAF but does no work. */
  isPaused?: () => boolean;
  /** Read every frame; multiplies how many simulation steps run per second. */
  speed?: () => number;
  /** Runs once after the frame's steps, e.g. a WebGL render call. */
  render?: () => void;
}

/**
 * Drives an effect at a fixed 60 steps per second, whatever the display's refresh
 * rate: a 120 Hz screen no longer plays the animation twice as fast. `speed`
 * scales the step rate, so it can change every frame without restarting anything.
 *
 * The first step runs immediately so a paused or reduced-motion component still
 * shows a frame. Work is skipped while the element is scrolled out of view, and
 * hidden tabs are already throttled by requestAnimationFrame.
 */
export function runLoop(
  element: Element,
  step: () => void,
  { isPaused = () => false, speed = () => 1, render }: LoopOptions = {},
): () => void {
  if (typeof window === "undefined") return () => {};

  let frameId = 0;
  let visible = true;
  let last = 0;
  let pending = 0;

  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry?.isIntersecting ?? true;
        });
  observer?.observe(element);

  const tick = (now: number) => {
    frameId = requestAnimationFrame(tick);

    if (!visible || isPaused()) {
      last = 0;
      return;
    }

    // After a pause or the first frame, start from a single step instead of
    // replaying the whole gap.
    const elapsed = last === 0 ? STEP_MS : Math.min(now - last, 250);
    last = now;

    const rate = Math.max(0, speed());
    pending += (elapsed / STEP_MS) * rate;

    let steps = 0;
    while (pending >= 1 && steps < MAX_STEPS_PER_FRAME) {
      step();
      pending -= 1;
      steps += 1;
    }
    // Drop what a slow device could not catch up on rather than spiralling.
    if (pending >= 1) pending = 0;

    if (steps > 0) render?.();
  };

  step();
  render?.();
  frameId = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frameId);
    observer?.disconnect();
  };
}
