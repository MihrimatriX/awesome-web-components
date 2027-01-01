"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { type ImageItem, type SceneName, sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { toInt, toNumber } from "../core/utils";
import { styles } from "./SplitSliderStyles";

export interface SplitSliderItem extends ImageItem {
  /** Colour of the whole stage while this slide is in front. Defaults to a slate blue. */
  color?: string;
  /** Adds a link under the text. */
  href?: string;
  /** Text of that link. Defaults to "Read more". */
  linkLabel?: string;
}

export interface SplitSliderProps extends BaseProps {
  /** Slides with `src`, `alt`, `title`, `text`, `color` and an optional link. @default six drawn places */
  items?: SplitSliderItem[];
  /** Index of the slide in front, when the parent controls it. Pair it with `onIndexChange`. */
  index?: number;
  /** First slide when the component keeps its own state. @default 0 */
  defaultIndex?: number;
  /** Called with the index of the slide that is coming to the front. */
  onIndexChange?: (index: number) => void;
  /** Move on by itself until someone uses the slider. It waits under the mouse. @default true */
  autoPlay?: boolean;
  /** Seconds each slide stays in front during autoplay (1.5-60). @default 4 */
  interval?: number;
  /** How many earlier slides peek out behind the front one (0-3). @default 3 */
  stack?: number;
}

const PREFIX = "mxac-split-slider";
/** Front, three behind, one fading out at the back, one parked and one waiting to come in. */
const MIN_PANELS = 7;
/** Pause between two slides when a jump passes several. */
const RIFFLE_MS = 130;
const SWIPE = 36;
const FALLBACK = "#3d5a80";

const SLIDES: Array<[SceneName, string, string, string, string]> = [
  [
    "coast",
    "Salt and wind",
    "Low tide leaves a mile of mirror. Bring nothing, stay late.",
    "#1583b8",
    "A bright bay under drifting clouds",
  ],
  [
    "dunes",
    "High desert",
    "The ridge moves a little every night. No path lasts a week.",
    "#d96a22",
    "Orange dunes under a low sun",
  ],
  [
    "forest",
    "First fog",
    "Cedar, moss, and a light that arrives about an hour late.",
    "#1f7a58",
    "Pine forest in green mist",
  ],
  [
    "city",
    "Night lights",
    "Nine bridges, one last train, and noodles at two in the morning.",
    "#7a3a98",
    "A city skyline at dusk",
  ],
  [
    "canyon",
    "Red walls",
    "Every layer took a thousand years. Walk down slowly.",
    "#b93a48",
    "Red canyon walls in layers",
  ],
  [
    "fjord",
    "Quiet water",
    "The echo comes back four times. The ferry only comes twice.",
    "#266a86",
    "A still fjord between mountains",
  ],
];
const DEFAULT_ITEMS: SplitSliderItem[] = SLIDES.map(([scene, title, text, color, alt]) => ({
  src: sceneImage(scene, 640, 720),
  alt,
  title,
  text,
  color,
}));

const wrap = (value: number, count: number) => ((value % count) + count) % count;

/** The quicker way round to a slide `by` further on; forwards when both are as long. */
function shortest(by: number, count: number): number {
  const half = Math.floor((count - 1) / 2);
  return wrap(by + half, count) - half;
}

type Place = "front" | "stack" | "fading" | "parked" | "waiting";

function placeOf(depth: number, total: number, stack: number): Place {
  if (depth === 0) return "front";
  if (depth <= stack) return "stack";
  if (depth === total - 1) return "waiting";
  return depth === stack + 1 ? "fading" : "parked";
}

/** A slide comes in as two halves from opposite sides and pushes the earlier ones back onto a pile. */
export function SplitSlider({
  items = DEFAULT_ITEMS,
  index,
  defaultIndex = 0,
  onIndexChange,
  autoPlay = true,
  interval = 4,
  stack = 3,
  paused,
  respectReducedMotion,
  ...rest
}: SplitSliderProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const count = items.length;
  const many = count > 1;
  const pile = many ? toInt(stack, 3, 0, 3) : 0;
  // A short list goes round more than once, or the pile would run out of slides.
  const total = many ? count * Math.ceil(MIN_PANELS / count) : count;
  const seconds = toNumber(interval, 4, 1.5, 60);

  const stageRef = useRef<HTMLDivElement>(null);
  // Positions never wrap, so "one further" and "one back" stay different on a list of two.
  const [at, setAt] = useState(() => toInt(index ?? defaultIndex, 0, 0, Math.max(0, count - 1)));
  const [goal, setGoal] = useState(at);
  const [back, setBack] = useState(false);
  const [touring, setTouring] = useState(true);
  const [held, setHeld] = useState(false);
  const active = many ? wrap(goal, count) : 0;
  const wanted = useRef<number | null>(null);

  useEffect(() => {
    if (at === goal) return undefined;
    const way = Math.sign(goal - at);
    const step = () => {
      setBack(way < 0);
      setAt(stopped ? goal : at + way);
    };
    const timer = window.setTimeout(step, RIFFLE_MS);
    return () => window.clearTimeout(timer);
  }, [at, goal, stopped]);

  /** Aims at a position and takes the first step at once. */
  const aim = (next: number) => {
    if (next === goal) return;
    setGoal(next);
    const way = Math.sign(next - at);
    if (way === 0) return;
    setBack(way < 0);
    setAt(stopped ? next : at + way);
  };

  const go = (next: number) => {
    if (!many || next === goal) return;
    const slide = wrap(next, count);
    wanted.current = next;
    if (slide !== active) onIndexChange?.(slide);
    if (index === undefined || slide === active) aim(next);
  };

  const follow = useLatest(() => {
    if (index === undefined || !many) return;
    const slide = toInt(index, 0, 0, count - 1);
    if (slide === active) return;
    const asked = wanted.current;
    wanted.current = null;
    if (asked !== null && wrap(asked, count) === slide) aim(asked);
    else {
      // The parent has its own plan, so the automatic show gives way.
      setTouring(false);
      aim(goal + shortest(slide - active, count));
    }
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the parent picks another slide
  useEffect(() => follow.current(), [index, follow]);

  const playing = autoPlay && touring && !held && !stopped && many;
  useDemoTimer(stageRef, () => go(goal + 1), { playing, everyMs: seconds * 1000 });

  const use = (next: number) => {
    setTouring(false);
    go(next);
  };

  const swipe = useRef({ id: -1, x: 0, y: 0, done: false });
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, done: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = swipe.current;
    if (event.pointerId !== state.id || state.done) return;
    const dx = event.clientX - state.x;
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(event.clientY - state.y)) return;
    state.done = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    use(goal - Math.sign(dx));
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = swipe.current;
    if (event.pointerId !== state.id) return;
    state.id = -1;
    // The click that follows a swipe still has to be swallowed.
    if (state.done) window.setTimeout(() => (state.done = false));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    use(goal + by);
  };

  const current = items[active];
  return (
    <EffectRoot
      {...rest}
      defaultHeight={460}
      label="Split slider"
      aria-roledescription="carousel"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`--${PREFIX}-color`]: current?.color ?? FALLBACK,
        [`--${PREFIX}-pile`]: pile,
        [`--${PREFIX}-interval`]: `${seconds}s`,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: swiping and arrow keys add to the buttons inside */}
      <div
        ref={stageRef}
        className={PREFIX}
        data-back={back || undefined}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerEnter={(event) => setHeld(event.pointerType === "mouse")}
        onPointerLeave={() => setHeld(false)}
        onFocus={(event) => {
          // A slide must not leave while the keyboard is on it.
          if (event.target.matches(":focus-visible")) setTouring(false);
        }}
        onClickCapture={(event) => {
          if (!swipe.current.done) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <div className={`${PREFIX}-deck`}>
          {Array.from({ length: total }, (_, i) => {
            const item = items[i % count]!;
            const depth = many ? wrap(at - i, total) : 0;
            const place = many ? placeOf(depth, total, pile) : "front";
            const level = place === "waiting" ? 0 : Math.min(depth, pile + 1);
            const front = place === "front";
            return (
              <div
                key={i}
                className={`${PREFIX}-panel`}
                data-place={place}
                aria-hidden={front ? undefined : true}
                inert={!front}
                style={
                  {
                    [`--${PREFIX}-level`]: level,
                    [`--${PREFIX}-own`]: item.color ?? FALLBACK,
                    zIndex: place === "waiting" ? 20 : 10 - level,
                  } as CSSProperties
                }
              >
                <div className={`${PREFIX}-half ${PREFIX}-media`}>
                  <div>
                    <img src={item.src} alt={item.alt ?? ""} draggable={false} decoding="async" />
                  </div>
                </div>
                <div className={`${PREFIX}-half ${PREFIX}-copy`}>
                  <div>
                    <span className={`${PREFIX}-number`} aria-hidden="true">
                      {String((i % count) + 1).padStart(2, "0")}
                    </span>
                    {item.title ? (
                      <h3 data-long={item.title.length > 22 || undefined}>{item.title}</h3>
                    ) : null}
                    {item.text ? <p>{item.text}</p> : null}
                    {item.href ? (
                      <a href={item.href} draggable={false}>
                        {item.linkLabel ?? "Read more"}
                        <Icon name="arrowRight" strokeWidth={2.2} />
                      </a>
                    ) : null}
                  </div>
                </div>
                <div className={`${PREFIX}-shade`} />
              </div>
            );
          })}
          {many ? (
            <div className={`${PREFIX}-arrows`}>
              <button type="button" aria-label="Previous slide" onClick={() => use(goal - 1)}>
                <Icon name="arrowLeft" strokeWidth={2} />
              </button>
              <button type="button" aria-label="Next slide" onClick={() => use(goal + 1)}>
                <Icon name="arrowRight" strokeWidth={2} />
              </button>
            </div>
          ) : null}
          {many ? (
            <div className={`${PREFIX}-marks`}>
              {items.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={item.title ?? item.alt ?? `Slide ${i + 1}`}
                  aria-current={i === active || undefined}
                  onClick={() => {
                    use(goal + shortest(i - active, count));
                  }}
                >
                  <span
                    key={`${goal} ${playing}`}
                    data-filling={(i === active && playing) || undefined}
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className={`${PREFIX}-status`} aria-live={playing ? "off" : "polite"}>
          {count ? `${active + 1} of ${count}: ${current?.title ?? current?.alt ?? ""}` : null}
        </div>
      </div>
    </EffectRoot>
  );
}
