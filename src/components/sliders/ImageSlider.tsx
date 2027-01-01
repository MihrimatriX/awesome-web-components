"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type ImageItem, SCENE_NAMES, sceneItems } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, toInt, toNumber } from "../core/utils";
import { createTurner, wrap } from "./ImageSliderMotion";
import { styles } from "./ImageSliderStyles";

export interface ImageSliderItem extends ImageItem {
  /** Smaller picture for the strip. Defaults to `src`. */
  thumbnail?: string;
  /** Adds a link under the text. */
  href?: string;
  /** Text of that link. @default "Read more" */
  linkText?: string;
}

export interface ImageSliderProps extends BaseProps {
  /** Pictures with `src`, `alt`, `title`, `text` and an optional `thumbnail`, `href`, `linkText`. @default six drawn landscapes */
  items?: ImageSliderItem[];
  /** Index of the current picture, when the parent controls it. Pair it with `onIndexChange`. */
  index?: number;
  /** First picture when the component keeps its own state. @default 0 */
  defaultIndex?: number;
  /** Called with the index of the picture that is opening. */
  onIndexChange?: (index: number) => void;
  /** Move on by itself. It waits while the pointer or the keyboard focus is inside. @default true */
  autoPlay?: boolean;
  /** Seconds each picture stays. @default 6 */
  interval?: number;
  /** Colour of the counter, the progress ring and the focus outline. @default "#ffc46b" */
  accentColor?: string;
}

const PREFIX = "mxac-image-slider";

const DEFAULT_TEXT: Record<string, string> = {
  fjord: "Still water between old walls of stone, and nobody else on the jetty.",
  dunes: "Warm sand that never keeps a footprint for longer than an afternoon.",
  forest: "Pines standing in the first light, each one breathing out the night.",
  aurora: "Green fire over a frozen ridge. Bring gloves, and somebody to wake up.",
  coast: "Salt air, pale clouds and a tide that is in no hurry at all.",
  city: "A thousand windows waking at dusk, one kettle and one lamp at a time.",
};
const DEFAULT_ITEMS: ImageSliderItem[] = sceneItems(6).map((item, index) => ({
  ...item,
  text: DEFAULT_TEXT[SCENE_NAMES[index] ?? ""],
}));

/** Pictures grow out of their thumbnail to fill the box, and shrink back into it. */
export function ImageSlider({
  items = DEFAULT_ITEMS,
  index,
  defaultIndex = 0,
  onIndexChange,
  autoPlay = true,
  interval = 6,
  accentColor = "#ffc46b",
  paused,
  respectReducedMotion,
  ...rest
}: ImageSliderProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const count = items.length;
  const last = Math.max(0, count - 1);
  const [own, setOwn] = useState(() => toInt(defaultIndex, 0, 0, last));
  const active = toInt(index ?? own, 0, 0, last);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const picturesRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLButtonElement>(null);

  const motion = useRef({
    shown: active,
    /** How the picture that was asked for should arrive. */
    request: null as { to: number; back: boolean } | null,
    progress: 0,
  });
  const [turner] = useState(createTurner);
  const drag = useRef({ id: -1, x: 0, y: 0, time: 0, moved: false });

  const go = (to: number, back = false) => {
    if (count < 2) return;
    const next = wrap(to, count);
    if (next === active) return;
    motion.current.request = { to: next, back };
    if (index === undefined) setOwn(next);
    onIndexChange?.(next);
  };

  const drawProgress = () => {
    ringRef.current?.style.setProperty(
      `--${PREFIX}-progress`,
      Math.min(1, motion.current.progress).toFixed(4),
    );
  };

  const running = autoPlay && playing && count > 1 && !stopped;
  const moving = running && !hovered && !focused;
  useVisibleLoop(
    stripRef,
    () => {
      const state = motion.current;
      if (drag.current.moved) return;
      state.progress += 1 / (60 * toNumber(interval, 6, 1.5, 120));
      if (state.progress >= 1) {
        state.progress = 0;
        go(active + 1);
      }
      drawProgress();
    },
    { moving },
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs only when the picture changes
  useLayoutEffect(() => {
    const state = motion.current;
    const from = state.shown;
    if (from === active) return;
    const { request } = state;
    state.shown = active;
    state.request = null;
    state.progress = 0;
    drawProgress();
    const back =
      request?.to === active ? request.back : count > 2 && active === wrap(from - 1, count);
    const stage = stageRef.current;
    const pictures = picturesRef.current?.children;
    const words = wordsRef.current?.children;
    const strip = stripRef.current;
    if (stopped || from >= count || !stage || !pictures || !words || !strip) return;
    turner.turn({ stage, pictures, words, strip, from, to: active, back });
  }, [active]);

  useEffect(() => {
    if (stopped) turner.finish();
  }, [stopped, turner]);

  const shift = (amount: number) =>
    stageRef.current?.style.setProperty(`--${PREFIX}-drag`, amount.toFixed(4));

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      moved: false,
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (event.pointerId !== state.id || count < 2) return;
    const dx = event.clientX - state.x;
    if (!state.moved) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(event.clientY - state.y)) return;
      state.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "true";
    }
    shift(clamp(dx / event.currentTarget.clientWidth, -1, 1));
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (event.pointerId !== state.id) return;
    state.id = -1;
    if (!state.moved) return;
    shift(0);
    delete event.currentTarget.dataset.dragging;
    // The click that follows a drag still has to be swallowed.
    window.setTimeout(() => {
      state.moved = false;
    });
    if (event.type === "pointercancel") return;
    const dx = event.clientX - state.x;
    const speed = Math.abs(dx) / Math.max(1, event.timeStamp - state.time);
    const far = Math.abs(dx) > Math.min(90, event.currentTarget.clientWidth * 0.18);
    if (!far && !(speed > 0.45 && Math.abs(dx) > 18)) return;
    if (dx < 0) go(active + 1);
    else go(active - 1, true);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Focus that came from a click counts once the keyboard is used.
    setFocused(true);
    if (event.key === "ArrowRight") go(active + 1);
    else if (event.key === "ArrowLeft") go(active - 1, true);
    else if (event.key === "Home") go(0, true);
    else if (event.key === "End") go(last);
    else return;
    event.preventDefault();
  };

  const many = count > 1;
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
      cssVars={{ [`--${PREFIX}-accent`]: accentColor, [`--${PREFIX}-more`]: last }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: swiping and arrow keys add to the buttons inside */}
      <div
        className={PREFIX}
        ref={stageRef}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event: FocusEvent) => setFocused(event.target.matches(":focus-visible"))}
        onBlur={() => setFocused(false)}
        onClickCapture={(event) => {
          if (!drag.current.moved) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <div className={`${PREFIX}-pictures`} ref={picturesRef}>
          {items.map((item, i) => (
            <div key={i} className={`${PREFIX}-picture`} data-on={i === active}>
              <div className={`${PREFIX}-photo`}>
                <img src={item.src} alt={item.alt ?? ""} draggable={false} decoding="async" />
              </div>
              <div className={`${PREFIX}-shade`} />
            </div>
          ))}
        </div>

        <div
          className={`${PREFIX}-words`}
          ref={wordsRef}
          aria-live={moving ? "off" : "polite"}
          aria-atomic="true"
        >
          {items.map((item, i) => (
            <div key={i} className={`${PREFIX}-entry`} data-on={i === active}>
              <div className={`${PREFIX}-line ${PREFIX}-count`}>
                <span>
                  {String(i + 1).padStart(2, "0")}
                  <i> / {String(count).padStart(2, "0")}</i>
                </span>
              </div>
              {item.title ? (
                <div
                  className={`${PREFIX}-line ${PREFIX}-title`}
                  style={{ [`--${PREFIX}-letters`]: item.title.length } as CSSProperties}
                >
                  <span>{item.title}</span>
                </div>
              ) : null}
              {item.text ? (
                <div className={`${PREFIX}-line ${PREFIX}-text`}>
                  <span>{item.text}</span>
                </div>
              ) : null}
              {item.href ? (
                <div className={`${PREFIX}-line ${PREFIX}-more`}>
                  <a href={item.href} draggable={false}>
                    {item.linkText ?? "Read more"}
                    <Icon name="arrowRight" strokeWidth={2} />
                  </a>
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div className={`${PREFIX}-strip`} ref={stripRef}>
          {many
            ? items.map((item, i) => {
                const place = wrap(i - active - 1, count);
                return (
                  <button
                    key={i}
                    type="button"
                    // A shortcut for the pointer; the arrows cover the keyboard.
                    tabIndex={-1}
                    className={`${PREFIX}-thumb`}
                    data-place={place}
                    style={{ [`--${PREFIX}-place`]: place } as CSSProperties}
                    aria-label={`Show ${item.title ?? item.alt ?? `picture ${i + 1}`}`}
                    aria-current={i === active || undefined}
                    onClick={() => go(i)}
                  >
                    <img
                      src={item.thumbnail ?? item.src}
                      alt=""
                      draggable={false}
                      decoding="async"
                    />
                    {item.title ? <span>{item.title}</span> : null}
                  </button>
                );
              })
            : null}
        </div>

        {many ? (
          <div className={`${PREFIX}-controls`}>
            <button
              type="button"
              className={`${PREFIX}-button`}
              aria-label="Previous picture"
              onClick={() => go(active - 1, true)}
            >
              <Icon name="arrowLeft" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={`${PREFIX}-button`}
              aria-label="Next picture"
              onClick={() => go(active + 1)}
            >
              <Icon name="arrowRight" strokeWidth={2} />
            </button>
            {autoPlay && !stopped ? (
              <button
                type="button"
                ref={ringRef}
                className={`${PREFIX}-button ${PREFIX}-play`}
                aria-label={playing ? "Pause the slideshow" : "Play the slideshow"}
                onClick={() => setPlaying(!playing)}
              >
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <circle cx="20" cy="20" r="18.5" pathLength="1" />
                </svg>
                <Icon name={playing ? "pause" : "play"} strokeWidth={2.2} />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </EffectRoot>
  );
}
