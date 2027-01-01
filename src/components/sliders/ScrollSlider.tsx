"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type ImageItem, SCENE_NAMES, sceneItems } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import { observeResize, observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { clamp, cx, toInt } from "../core/utils";
import { styles } from "./ScrollSliderStyles";

export interface ScrollSliderItem extends ImageItem {
  /** Light behind the slide. Defaults to the accent colour. */
  color?: string;
}

export interface ScrollSliderProps extends BaseProps {
  /** Pictures with `src`, `alt`, `title`, `text` and an optional `color`. @default six drawn landscapes */
  items?: ScrollSliderItem[];
  /** Index of the current slide, when the parent controls it. Pair it with `onIndexChange`. */
  index?: number;
  /** First slide when the component keeps its own state. @default 0 */
  defaultIndex?: number;
  /** Called with the index of the slide that reached the centre. */
  onIndexChange?: (index: number) => void;
  /** Colour of the progress rail and the ring around the picture. @default "#2dfc7a" */
  accentColor?: string;
  /** Move on by itself until someone scrolls, clicks or uses a key. @default true */
  autoPlay?: boolean;
}

const PREFIX = "mxac-scroll-slider";
const TOUR_DELAY = 3000;
/** With more slides the dots on the rail would run into each other. */
const MAX_STOPS = 12;

const DEFAULT_TEXT: Record<string, [text: string, color: string]> = {
  fjord: ["Still water between old walls of stone.", "#3c93b0"],
  dunes: ["Warm sand that never keeps a footprint.", "#d98344"],
  forest: ["Pines standing in the first light.", "#3f9a72"],
  aurora: ["Green fire over a frozen ridge.", "#2b7fb0"],
  coast: ["Salt air and an unhurried tide.", "#2aa3b8"],
  city: ["A thousand windows waking at dusk.", "#9a3f9e"],
};
const DEFAULT_ITEMS: ScrollSliderItem[] = sceneItems(6, 640, 640).map((item, index) => {
  const [text, color] = DEFAULT_TEXT[SCENE_NAMES[index] ?? ""] ?? [];
  return { ...item, text, color };
});

/** Where a picture is on the curve, `offset` slides away from the centre, in % of the box. */
function curve(offset: number) {
  const bend = clamp(offset, -1.5, 1.5);
  return { x: offset * 41, y: Math.sin((bend * Math.PI) / 2.3) * 47 };
}

const TRAIL = Array.from({ length: 41 }, (_, index) => {
  const { x, y } = curve(-1.6 + index * 0.08);
  return `${index ? "L" : "M"}${(x + 50).toFixed(2)} ${(y + 50).toFixed(2)}`;
}).join("");

function pictureStyle(offset: number): CSSProperties {
  const { x, y } = curve(offset);
  const near = Math.max(0, 1 - Math.abs(offset));
  // Smoothstep: the picture lingers at full size, then lets go quickly.
  const size = near * near * (3 - 2 * near);
  return {
    transform: `translate3d(${x.toFixed(3)}cqw, ${y.toFixed(3)}cqh, 0) scale(${(0.46 + 0.54 * size).toFixed(4)})`,
    zIndex: Math.round(size * 10) + 1,
    visibility: Math.abs(offset) < 1.7 ? "visible" : "hidden",
    [`--${PREFIX}-near`]: size.toFixed(4),
    [`--${PREFIX}-shift`]: clamp(offset, -1, 1).toFixed(4),
  } as CSSProperties;
}

/** Title lines roll like a counter; only the two around the centre can be seen. */
function wordsStyle(offset: number): CSSProperties {
  return {
    visibility: Math.abs(offset) < 0.98 ? "visible" : "hidden",
    [`--${PREFIX}-shift`]: clamp(offset, -1, 1).toFixed(4),
  } as CSSProperties;
}

function glowStyle(offset: number): CSSProperties {
  const near = Math.max(0, 1 - Math.abs(offset));
  return { opacity: near.toFixed(3), visibility: near ? "visible" : "hidden" };
}

function applyStyle(node: Element | undefined, style: CSSProperties) {
  if (!(node instanceof HTMLElement)) return;
  for (const [name, value] of Object.entries(style)) {
    if (name.startsWith("--")) node.style.setProperty(name, String(value));
    else node.style[name as "transform"] = String(value);
  }
}

/** Scrolling inside the box sends big round pictures along a curve, past a rolling title. */
export function ScrollSlider({
  items = DEFAULT_ITEMS,
  index,
  defaultIndex = 0,
  onIndexChange,
  accentColor = "#2dfc7a",
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: ScrollSliderProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const count = items.length;
  const last = Math.max(0, count - 1);
  // The first picture is rendered as markup; after that the scroll position draws everything.
  const [first] = useState(() => toInt(index ?? defaultIndex, 0, 0, last));
  const [active, setActive] = useState(first);
  const current = Math.min(active, last);
  const [touring, setTouring] = useState(true);

  const scrollerRef = useRef<HTMLElement>(null);
  const picturesRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const glowsRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const motion = useRef({
    /** Drawn position, in slides. It trails the scroll position for a soft landing. */
    shown: first,
    /** Position of the last `draw`; NaN makes the next one place every slide. */
    drawn: Number.NaN,
    frame: 0,
    time: 0,
    idle: 0,
    /** Slide a jump is heading for; slides passed on the way are not reported. */
    target: null as number | null,
    /** Slide the last movement started from. */
    settled: first,
    reported: first,
  });

  const draw = (position: number) => {
    const before = motion.current.drawn;
    motion.current.drawn = position;
    for (let i = 0; i < count; i += 1) {
      const offset = i - position;
      // Hidden before and hidden now: nothing to write.
      if (Math.abs(offset) > 1.7 && Math.abs(i - before) > 1.7) continue;
      applyStyle(picturesRef.current?.children[i], pictureStyle(offset));
      applyStyle(wordsRef.current?.children[i], wordsStyle(offset));
      applyStyle(glowsRef.current?.children[i], glowStyle(offset));
    }
    const part = last ? clamp(position / last, 0, 1) : 1;
    railRef.current?.style.setProperty(`--${PREFIX}-progress`, part.toFixed(4));
  };

  /** Scroll distance from one slide to the next. */
  const stepSize = () => {
    const scroller = scrollerRef.current;
    return scroller && last ? (scroller.scrollHeight - scroller.clientHeight) / last : 0;
  };
  const scrolled = () => {
    const step = stepSize();
    return step ? clamp((scrollerRef.current?.scrollTop ?? 0) / step, 0, last) : 0;
  };

  const report = (next: number) => {
    if (next === motion.current.reported) return;
    motion.current.reported = next;
    setActive(next);
    onIndexChange?.(next);
  };

  const follow = (time: number) => {
    const state = motion.current;
    const goal = scrolled();
    const gap = goal - state.shown;
    const delta = Math.min(50, time - state.time || 16);
    state.time = time;
    if (latest.current.stopped || Math.abs(gap) < 0.0008) {
      state.shown = goal;
      state.frame = 0;
    } else {
      state.shown += gap * (1 - Math.exp(-delta / 90));
      state.frame = requestAnimationFrame((now) => latest.current.follow(now));
    }
    draw(state.shown);
  };

  const onScroll = () => {
    const state = motion.current;
    if (stopped) follow(0);
    else if (!state.frame) {
      state.time = 0;
      state.frame = requestAnimationFrame((now) => latest.current.follow(now));
    }
    if (state.target === null) report(Math.round(scrolled()));
    // Older Safari versions have no scrollend event.
    if (!("onscrollend" in window)) {
      clearTimeout(state.idle);
      state.idle = setTimeout(() => latest.current.onScrollEnd(), 160) as unknown as number;
    }
  };

  const goTo = (next: number) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const goal = clamp(next, 0, last);
    const top = goal * stepSize();
    motion.current.settled = goal;
    if (Math.abs(scroller.scrollTop - top) >= 2) {
      motion.current.target = goal;
      scroller.scrollTo({ top, behavior: stopped ? "instant" : "smooth" });
    }
    report(goal);
  };

  /** One wheel notch or a short swipe is enough: finish the step in the direction it went. */
  const onScrollEnd = () => {
    const state = motion.current;
    state.target = null;
    const at = scrolled();
    const floor = Math.floor(at);
    const part = at - floor;
    const forward = at > state.settled;
    const next = part > (forward ? 0.1 : 0.9) ? floor + 1 : floor;
    goTo(next);
    // A parent that did not take the new index keeps its own slide.
    const own = index === undefined ? next : toInt(index, next, 0, last);
    if (own !== next) {
      state.reported = own;
      setActive(own);
      goTo(own);
    }
  };

  const latest = useLatest({ follow, onScrollEnd, goTo, draw, stepSize, stopped, current, last });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;
    const state = motion.current;
    const stop = observeResize(scroller, () => {
      // The distance between slides follows the box, so put the same slide back.
      scroller.scrollTop = state.settled * latest.current.stepSize();
      latest.current.draw(state.shown);
    });
    return () => {
      stop();
      cancelAnimationFrame(state.frame);
      clearTimeout(state.idle);
      state.frame = 0;
    };
  }, [latest]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: other slides need to be placed once
  useLayoutEffect(() => {
    const state = motion.current;
    state.settled = Math.min(state.settled, last);
    state.shown = Math.min(state.shown, last);
    state.drawn = Number.NaN;
    latest.current.draw(state.shown);
  }, [items, last, latest]);

  useEffect(() => {
    if (index === undefined) return;
    const next = toInt(index, 0, 0, latest.current.last);
    if (next !== motion.current.reported) latest.current.goTo(next);
  }, [index, latest]);

  const takeOver = () => {
    motion.current.target = null;
    setTouring(false);
  };

  const tour = autoPlay && touring && !stopped && count > 1;
  useEffect(() => {
    const words = wordsRef.current;
    if (!words || !tour) return undefined;
    let timer = 0;
    const stop = observeVisibility(words, (visible) => {
      window.clearInterval(timer);
      if (!visible) return;
      timer = window.setInterval(() => {
        const { current: at, last: end, goTo: go } = latest.current;
        if (!scrollerRef.current?.matches(":hover")) go(at === end ? 0 : at + 1);
      }, TOUR_DELAY);
    });
    return () => {
      stop();
      window.clearInterval(timer);
    };
  }, [tour, latest]);

  const onKeyDown = (event: KeyboardEvent) => {
    let next: number;
    if (["ArrowDown", "ArrowRight", "PageDown"].includes(event.key)) next = current + 1;
    else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(event.key)) next = current - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    setTouring(false);
    // Past the ends the key goes on to scroll the page.
    if (next < 0 || next > last) return;
    event.preventDefault();
    goTo(next);
  };

  const press = (next: number) => () => {
    setTouring(false);
    goTo(next);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Picture slider"
      aria-roledescription="carousel"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ [`--${PREFIX}-accent`]: accentColor, [`--${PREFIX}-count`]: last }}
    >
      <section
        className={PREFIX}
        ref={scrollerRef}
        tabIndex={count ? 0 : undefined}
        aria-label={
          !count
            ? undefined
            : `Slide ${current + 1} of ${count}: ${items[current]?.title ?? items[current]?.alt ?? ""}`
        }
        onScroll={onScroll}
        onScrollEnd={onScrollEnd}
        onWheel={takeOver}
        onPointerDown={takeOver}
        onKeyDown={onKeyDown}
      >
        {count ? (
          <div className={`${PREFIX}-track`}>
            <div className={`${PREFIX}-stage`}>
              <div className={`${PREFIX}-glows`} ref={glowsRef} aria-hidden="true">
                {items.map((item, i) => (
                  <span
                    key={i}
                    style={
                      {
                        ...glowStyle(i - first),
                        [`--${PREFIX}-glow`]: item.color ?? accentColor,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
              <svg
                className={`${PREFIX}-trail`}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d={TRAIL} vectorEffect="non-scaling-stroke" />
              </svg>

              <div className={`${PREFIX}-pictures`} ref={picturesRef}>
                {items.map((item, i) => (
                  <div
                    key={i}
                    className={`${PREFIX}-picture`}
                    style={pictureStyle(i - first)}
                    aria-hidden={i === current ? undefined : true}
                    onClick={i === current ? undefined : press(i)}
                  >
                    <div className={`${PREFIX}-lens`}>
                      <img src={item.src} alt={item.alt ?? ""} draggable={false} decoding="async" />
                    </div>
                  </div>
                ))}
              </div>

              <div className={`${PREFIX}-words`} ref={wordsRef}>
                {items.map((item, i) => (
                  <div
                    key={i}
                    className={`${PREFIX}-slide`}
                    style={
                      {
                        ...wordsStyle(i - first),
                        [`--${PREFIX}-letters`]: Math.max(1, item.title?.length ?? 1),
                      } as CSSProperties
                    }
                    aria-hidden={i === current ? undefined : true}
                  >
                    <div className={cx(`${PREFIX}-line`, `${PREFIX}-count`)}>
                      <span>
                        {String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                      </span>
                    </div>
                    {item.title ? (
                      <div className={cx(`${PREFIX}-line`, `${PREFIX}-title`)}>
                        <span>{item.title}</span>
                      </div>
                    ) : null}
                    {item.text ? (
                      <div className={cx(`${PREFIX}-line`, `${PREFIX}-text`)}>
                        <span>{item.text}</span>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              {count > 1 ? (
                <div
                  className={`${PREFIX}-rail`}
                  ref={railRef}
                  style={{ [`--${PREFIX}-progress`]: last ? first / last : 1 } as CSSProperties}
                >
                  <button
                    type="button"
                    className={`${PREFIX}-arrow`}
                    aria-label="Previous slide"
                    aria-disabled={current === 0}
                    onClick={press(current - 1)}
                  >
                    <Icon name="arrowUp" strokeWidth={2.4} />
                  </button>
                  <div className={`${PREFIX}-gauge`}>
                    <span className={`${PREFIX}-fill`} />
                    <span className={`${PREFIX}-thumb`} />
                    {(count > MAX_STOPS ? [] : items).map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`${PREFIX}-stop`}
                        style={{ top: `${last ? (i / last) * 100 : 50}%` }}
                        aria-label={item.title ?? `Slide ${i + 1}`}
                        aria-current={i === current || undefined}
                        onClick={press(i)}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`${PREFIX}-arrow`}
                    aria-label="Next slide"
                    aria-disabled={current === last}
                    onClick={press(current + 1)}
                  >
                    <Icon name="arrowDown" strokeWidth={2.4} />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </EffectRoot>
  );
}
