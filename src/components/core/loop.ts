const STEP_MS = 1000 / 60;
/** Once a frame's steps took this long, stop catching up: slow motion beats a stutter. */
const CATCH_UP_BUDGET_MS = 8;

export interface LoopOptions {
  /** While false the loop requests no frames at all; call `wake()` when it may have changed. */
  isActive?: () => boolean;
  /** Read every frame; multiplies how many simulation steps run per second. */
  speed?: () => number;
  /** Runs once after the frame's steps. Draw here when each frame repaints everything. */
  render?: () => void;
  /**
   * Steps to run before the first frame, so a paused or reduced-motion component
   * shows a finished picture instead of an empty box.
   */
  warmup?: number;
}

export interface Loop {
  /** Re-checks `isActive` and starts requesting frames again if it is true. */
  wake: () => void;
  stop: () => void;
}

/** Whole steps owed for a frame, ignoring the sub-millisecond jitter of rAF timestamps. */
export function stepsElapsed(elapsedMs: number): number {
  const steps = elapsedMs / STEP_MS;
  const whole = Math.round(steps);
  // Without this a 60 Hz screen alternates between 0 and 2 steps, which reads as judder.
  return whole > 0 && Math.abs(steps - whole) < 0.1 ? whole : steps;
}

/**
 * Drives an effect at a fixed 60 steps per second, whatever the display's refresh
 * rate: a 120 Hz screen no longer plays the animation twice as fast. `speed`
 * scales the step rate, so it can change every frame without restarting anything.
 *
 * The first frame is drawn immediately, even when inactive, so a paused or
 * reduced-motion component still shows something.
 */
export function runLoop(
  step: () => void,
  { isActive = () => true, speed = () => 1, render, warmup = 1 }: LoopOptions = {},
): Loop {
  let frameId = 0;
  let last = 0;
  let pending = 0;
  let stopped = false;

  const tick = (now: number) => {
    frameId = 0;
    if (stopped || !isActive()) {
      last = 0;
      return;
    }
    frameId = requestAnimationFrame(tick);

    // After a pause or the first frame, start from a single step instead of
    // replaying the whole gap.
    const rate = Math.max(0, speed());
    pending += (last === 0 ? 1 : stepsElapsed(now - last)) * rate;
    last = now;

    // Enough to keep pace on a 30 Hz screen (iOS low-power mode). Steps usually draw,
    // so replaying more than that only makes a struggling device slower still.
    const maxSteps = Math.max(2, Math.ceil(rate * 2));
    const started = performance.now();
    let steps = 0;
    while (pending >= 1 && steps < maxSteps) {
      step();
      pending -= 1;
      steps += 1;
      if (performance.now() - started > CATCH_UP_BUDGET_MS) break;
    }
    if (pending >= 1) pending = 0;

    if (steps > 0) render?.();
  };

  const wake = () => {
    if (!stopped && frameId === 0 && isActive()) frameId = requestAnimationFrame(tick);
  };

  for (let i = 0; i < warmup; i += 1) step();
  render?.();
  wake();

  return {
    wake,
    stop: () => {
      stopped = true;
      cancelAnimationFrame(frameId);
    },
  };
}
