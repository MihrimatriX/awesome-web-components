import { type KeyboardEvent, type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { useLatest } from "./hooks";
import { observeResize, observeVisibility } from "./observe";
import { clamp, toNumber } from "./utils";

/** Props of every component that turns scrolling inside its box into a 0–1 progress. */
export interface ScrollProgressProps {
  /**
   * Position from 0 to 1, when something outside the box drives it (the page's own scroll,
   * say). The box then stops scrolling by itself.
   */
  progress?: number;
  /** Called with the position (0–1) whenever the box scrolls. */
  onProgressChange?: (progress: number) => void;
  /** Glide to the end and back until someone scrolls, touches or uses a key. @default true */
  autoPlay?: boolean;
}

export interface ScrollProgressOptions extends ScrollProgressProps {
  /** Result of `useMotionPaused`: no gliding and no easing, but scrolling still works. */
  stopped: boolean;
  /** Time the automatic glide takes from one end to the other. */
  glideMs: number;
  /**
   * Draws one position straight to the DOM. `speed` is in whole lengths per second, negative
   * on the way back. Return true to be called again next frame although nothing scrolls.
   */
  draw: (progress: number, speed: number, deltaMs: number) => boolean | undefined;
}

const HOLD_MS = 1100;
/** How softly the drawn position trails the scroll position. */
const TRAIL_MS = 110;
const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
  "Spacebar",
]);

/** Position of the automatic glide: hold, go, hold, come back. */
function glideAt(time: number, glideMs: number): number {
  const at = time % ((HOLD_MS + glideMs) * 2);
  const wave = (ms: number) => (1 - Math.cos(Math.PI * clamp(ms / glideMs, 0, 1))) / 2;
  return at < HOLD_MS * 2 + glideMs ? wave(at - HOLD_MS) : 1 - wave(at - HOLD_MS * 2 - glideMs);
}

/** Maps `value` from `[from, to]` to 0–1 with soft ends. */
export function smooth(value: number, from: number, to: number): number {
  const part = clamp((value - from) / (to - from), 0, 1);
  return part * part * (3 - 2 * part);
}

/**
 * Connects a scrolling element to `draw`. Spread `scrollerProps` on the element that scrolls;
 * its content should be a tall track with a sticky stage inside.
 */
export function useScrollProgress(options: ScrollProgressOptions) {
  const { progress, autoPlay = true, stopped, glideMs } = options;
  const driven = progress !== undefined;
  const scrollerRef = useRef<HTMLElement>(null);
  const live = useLatest({ ...options, autoPlay, driven });

  const motion = useRef({
    /** Where the scroll position is. */
    goal: toNumber(progress, 0, 0, 1),
    /** What is drawn. */
    shown: toNumber(progress, 0, 0, 1),
    speed: 0,
    time: 0,
    frame: 0,
    glideTime: 0,
    reported: 0,
    visible: false,
    /** Set for good once someone scrolls. */
    taken: false,
  });

  // Everything below only touches refs, so one set of functions lasts for the component's life.
  const api = useRef<ReturnType<typeof createDriver>>(null);
  api.current ??= createDriver(scrollerRef, motion, live);
  const driver = api.current;

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;
    const state = motion.current;
    const stopResize = observeResize(scroller, driver.restore);
    const stopVisibility = observeVisibility(scroller, (visible) => {
      state.visible = visible;
      if (visible) driver.wake();
    });
    return () => {
      stopResize();
      stopVisibility();
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    };
  }, [driver]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: any of these may start or stop the glide
  useEffect(() => {
    if (stopped) driver.freeze();
    else driver.wake();
  }, [stopped, autoPlay, driven, glideMs, driver]);

  useLayoutEffect(() => {
    if (progress !== undefined) driver.aim(toNumber(progress, 0, 0, 1));
  }, [progress, driver]);

  return {
    /** True while `progress` is set: render no scroll track and no controls. */
    driven,
    /** Scrolls to a position, as a press on a control does. */
    goTo: driver.goTo,
    /** Draws the current position again, after the content changed. */
    redraw: driver.redraw,
    scrollerProps: {
      ref: scrollerRef,
      tabIndex: driven ? undefined : 0,
      "data-driven": driven || undefined,
      onScroll: driver.onScroll,
      onWheel: driver.take,
      onPointerDown: driver.take,
      onKeyDown: (event: KeyboardEvent) => {
        if (SCROLL_KEYS.has(event.key)) driver.take();
      },
    },
  };
}

interface Motion {
  goal: number;
  shown: number;
  speed: number;
  time: number;
  frame: number;
  glideTime: number;
  reported: number;
  visible: boolean;
  taken: boolean;
}

function createDriver(
  scrollerRef: RefObject<HTMLElement | null>,
  motion: RefObject<Motion>,
  live: RefObject<ScrollProgressOptions & { driven: boolean }>,
) {
  const distance = () => {
    const scroller = scrollerRef.current;
    return scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
  };
  const place = () => {
    const scroller = scrollerRef.current;
    if (scroller && !live.current.driven) scroller.scrollTop = motion.current.goal * distance();
  };
  const gliding = () => {
    const { autoPlay, stopped, driven } = live.current;
    return Boolean(autoPlay) && !stopped && !driven && !motion.current.taken;
  };

  const tick = (now: number) => {
    const state = motion.current;
    const { stopped, glideMs, draw } = live.current;
    const delta = clamp(state.time ? now - state.time : 16, 1, 50);
    state.time = now;
    state.frame = 0;

    const glide = gliding() && state.visible;
    if (glide) {
      state.glideTime += delta;
      state.goal = glideAt(state.glideTime, glideMs);
      place();
    }

    const before = state.shown;
    const gap = state.goal - before;
    const settled = stopped || Math.abs(gap) < 0.0004;
    state.shown = settled ? state.goal : before + gap * (1 - Math.exp(-delta / TRAIL_MS));
    const speed = stopped ? 0 : ((state.shown - before) / delta) * 1000;
    state.speed = stopped ? 0 : state.speed + (speed - state.speed) * (1 - Math.exp(-delta / 140));
    if (settled && Math.abs(state.speed) < 0.002) state.speed = 0;

    const busy = draw(state.shown, state.speed, delta);
    if (!stopped && (glide || !settled || busy || state.speed !== 0)) {
      state.frame = requestAnimationFrame(tick);
    } else {
      state.time = 0;
    }
  };

  const wake = () => {
    const state = motion.current;
    if (live.current.stopped || state.frame) return;
    state.time = 0;
    state.frame = requestAnimationFrame(tick);
  };

  const aim = (goal: number) => {
    const state = motion.current;
    state.goal = goal;
    if (live.current.stopped) tick(0);
    else wake();
  };

  const take = () => {
    motion.current.taken = true;
  };

  return {
    wake,
    aim,
    take,
    redraw: () => {
      live.current.draw(motion.current.shown, motion.current.speed, 0);
    },
    /** The track follows the box, so a resize has to put the same position back. */
    restore: () => {
      place();
      live.current.draw(motion.current.shown, motion.current.speed, 0);
    },
    /** Hold exactly the frame that is drawn now. */
    freeze: () => {
      const state = motion.current;
      cancelAnimationFrame(state.frame);
      state.frame = 0;
      state.time = 0;
      if (live.current.driven) return;
      state.goal = state.shown;
      place();
    },
    goTo: (goal: number) => {
      take();
      scrollerRef.current?.scrollTo({
        top: clamp(goal, 0, 1) * distance(),
        behavior: live.current.stopped ? "instant" : "smooth",
      });
    },
    onScroll: () => {
      const state = motion.current;
      const length = distance();
      if (live.current.driven || length <= 0) return;
      const at = clamp((scrollerRef.current?.scrollTop ?? 0) / length, 0, 1);
      if (Math.abs(at - state.reported) > 0.0005 || (at !== state.reported && at % 1 === 0)) {
        state.reported = at;
        live.current.onProgressChange?.(at);
      }
      // Our own placing rounds to whole pixels; anything further off is someone scrolling.
      const own = Math.abs(at - state.goal) * length < 1.5;
      if (own && (gliding() || at % 1 !== 0)) return;
      take();
      aim(at);
    },
  };
}
