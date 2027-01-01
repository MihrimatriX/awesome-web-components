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
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, cx, TAU, toInt, toNumber } from "../core/utils";
import { styles } from "./ImageOrbitStyles";

export interface ImageOrbitItem extends ImageItem {
  /** Light behind the title while this picture has the word. Defaults to a warm grey. */
  color?: string;
}

export interface ImageOrbitProps extends Omit<BaseProps, "onSelect">, SpeedProps {
  /** Pictures with `src`, `alt`, `title`, `text` and `color`. @default eight drawn landscapes */
  items?: ImageOrbitItem[];
  /** Picture that starts in front. @default 0 */
  defaultIndex?: number;
  /** How far the orbit may widen to fill the box (1-4). 1 always keeps a true circle. @default 3 */
  stretch?: number;
  /** How much smaller the far side gets (0-0.8). 0 keeps all pictures the same size. @default 0.42 */
  depth?: number;
  /** Background. @default "#f6efe3" */
  background?: string;
  /** Colour of the title, text and orbit line. @default "#2a211b" */
  inkColor?: string;
  /** Called when a picture is brought to the front by a click, tap or key. */
  onSelect?: (item: ImageOrbitItem, index: number) => void;
}

const PREFIX = "mxac-image-orbit";
/** Seconds a picture needs to take the place of the one before it. */
const TURN_TIME = 2.9;
/** Steps a chosen picture stays in front after the pointer has left. */
const HOLD = 300;
/** Buttons are laid out this much larger than they show, so a highlighted one stays sharp. */
const ROOM = 1.28;

const WORDS: Record<string, readonly [string, string]> = {
  fjord: ["Still water between old stone", "#6fb3c9"],
  dunes: ["Sand that never sleeps twice alike", "#f0a04b"],
  forest: ["Fog first, then the birds", "#6fbf95"],
  aurora: ["Green fire over a frozen ridge", "#4fb7a8"],
  coast: ["Salt air and an unhurried tide", "#6cc0ea"],
  city: ["Every window a small story", "#c98bd0"],
  canyon: ["Walls that keep the last light", "#e0787a"],
  meadow: ["Hills that roll until lunch", "#a9c85f"],
};
const DEFAULT_ITEMS: ImageOrbitItem[] = sceneItems(8, 360, 360).map((item, index) => {
  const [text, color] = WORDS[SCENE_NAMES[index] ?? ""] ?? [];
  return { ...item, text, color };
});

const wrap = (value: number, count: number) => ((value % count) + count) % count;
const ease = (value: number, goal: number, share: number) => value + (goal - value) * share;

/** A long title of several words goes on two or three lines, so that it stays large. */
function titleVars(title: string): CSSProperties {
  const word = Math.max(...title.split(/\s+/).map((part) => part.length));
  const lines = word === title.length || title.length < 13 ? 1 : title.length < 30 ? 2 : 3;
  const line = lines === 1 ? title.length : Math.max(word, Math.ceil((title.length * 1.2) / lines));
  return {
    [`--${PREFIX}-letters`]: Math.max(5, line),
    [`--${PREFIX}-lines`]: lines,
  } as CSSProperties;
}

interface Radii {
  x: number;
  y: number;
}

/**
 * Place of a picture `offset` turns (0-1) away from the front, which is at the bottom.
 * Without measured radii it is written in CSS lengths, so server HTML is already right.
 */
function place(offset: number, depth: number, grow: number, radii?: Radii): CSSProperties {
  const angle = offset * TAU;
  const near = (Math.cos(angle) + 1) / 2;
  // The front picture is large already and has the edge of the box below it.
  const extra = (ROOM - 1) * grow * (1 - near * 0.5);
  const scale = ((1 - depth * (1 - near)) * (1 + extra)) / ROOM;
  const x = Math.sin(angle);
  const y = Math.cos(angle);
  const shift = radii
    ? `${(x * radii.x).toFixed(2)}px, ${(y * radii.y).toFixed(2)}px`
    : `calc(var(--${PREFIX}-rx) * ${x.toFixed(4)}), calc(var(--${PREFIX}-ry) * ${y.toFixed(4)})`;
  return {
    transform: `translate3d(${shift}, 0) scale(${scale.toFixed(4)})`,
    zIndex: Math.round(near * 20 + grow * 30),
  };
}

/** Round pictures circle a title while staying upright; the one in front, or under the pointer, names it. */
export function ImageOrbit({
  items = DEFAULT_ITEMS,
  defaultIndex = 0,
  stretch = 3,
  depth = 0.42,
  background = "#f6efe3",
  inkColor = "#2a211b",
  onSelect,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: ImageOrbitProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const count = items.length;
  const pace = toNumber(speed, 1, -10, 10);
  const far = toNumber(depth, 0.42, 0, 0.8);
  const [first] = useState(() => toInt(defaultIndex, 0, 0, Math.max(0, count - 1)));

  const ringRef = useRef<HTMLDivElement>(null);
  const [front, setFront] = useState(first);
  /** Picture under the pointer or with the keyboard focus. */
  const [pointed, setPointed] = useState<number | null>(null);
  const active = pointed !== null && pointed < count ? pointed : front < count ? front : 0;

  // `at` counts pictures: a whole number has that picture exactly in front.
  const motion = useRef({ at: first, speed: 0, goal: null as number | null, hold: 0 });
  const grown = useRef<number[]>([]);

  /** In pixels, measured: cheaper per frame than lengths the browser has to work out. */
  const radii = useRef<Radii | undefined>(undefined);

  const draw = () => {
    const { at } = motion.current;
    for (let i = 0; i < count; i += 1) {
      const node = ringRef.current?.children[i];
      if (!(node instanceof HTMLElement)) continue;
      const style = place(
        (i - at) / count,
        far,
        grown.current[i] ?? (i === first ? 0.5 : 0),
        radii.current,
      );
      node.style.transform = String(style.transform);
      const layer = String(style.zIndex);
      if (node.style.zIndex !== layer) node.style.zIndex = layer;
    }
  };

  const growth = (i: number) => (i === pointed ? 1 : i === active ? 0.5 : 0);

  const step = () => {
    const state = motion.current;
    const cruise = pace / TURN_TIME / 60;
    if (state.goal !== null) {
      // Critically damped: glides in and stops without swinging back.
      const pull = 0.0064 * (state.goal - state.at) - 0.16 * state.speed;
      state.speed += pull;
      state.at += state.speed;
      if (Math.abs(state.goal - state.at) < 0.0005) {
        state.at = state.goal;
        state.speed = 0;
        if (pointed === null) state.hold -= 1;
        if (state.hold <= 0) state.goal = null;
      }
    } else {
      state.speed = ease(
        state.speed,
        pointed === null ? cruise : 0,
        pointed === null ? 0.03 : 0.14,
      );
      state.at += state.speed;
    }
    const next = wrap(Math.round(state.goal ?? state.at), Math.max(1, count));
    if (next !== front) setFront(next);
    for (let i = 0; i < count; i += 1) {
      grown.current[i] = ease(grown.current[i] ?? 0, growth(i), 0.13);
    }
    draw();
  };
  useVisibleLoop(ringRef, step, { moving: !stopped && count > 0 });

  /** Everything at its final place at once, for a component that holds still. */
  const settle = () => {
    const state = motion.current;
    if (state.goal !== null) Object.assign(state, { at: state.goal, speed: 0, goal: null });
    grown.current = items.map((_, i) => growth(i));
    draw();
  };
  const latest = useLatest({ draw, settle });

  // biome-ignore lint/correctness/useExhaustiveDependencies: these change the picture of a still ring
  useLayoutEffect(() => {
    if (stopped) latest.current.settle();
    else latest.current.draw();
  }, [stopped, pointed, front, items, far, latest]);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      radii.current = { x: entry.contentRect.width, y: entry.contentRect.height };
      latest.current.draw();
    });
    observer.observe(ring);
    return () => observer.disconnect();
  }, [latest]);

  // A shorter list must not leave the front on a picture that is gone, nor the ring turned to
  // another picture than the one that has the word.
  const counted = useRef(count);
  useLayoutEffect(() => {
    if (counted.current === count) return;
    counted.current = count;
    const next = front < count ? front : 0;
    Object.assign(motion.current, { at: next, speed: 0, goal: null, hold: 0 });
    setFront(next);
    latest.current.draw();
  }, [front, count, latest]);

  const bring = (index: number) => {
    const item = items[index];
    if (!item) return;
    const state = motion.current;
    const from = state.goal ?? state.at;
    state.goal = from + wrap(index - from + count / 2, count) - count / 2;
    state.hold = HOLD;
    setFront(index);
    onSelect?.(item, index);
    if (stopped) settle();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!by || count === 0) return;
    event.preventDefault();
    const next = wrap(active + by, count);
    (ringRef.current?.children[next] as HTMLElement | undefined)?.focus();
    bring(next);
  };

  // Fewer pictures may be larger; many shrink so that neighbours do not pile up.
  const share = clamp(1.72 / Math.max(6, count), 0.1, 0.25);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={480}
      label="Pictures in orbit"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`--${PREFIX}-bg`]: background,
        [`--${PREFIX}-ink`]: inkColor,
        [`--${PREFIX}-share`]: share.toFixed(4),
        [`--${PREFIX}-far`]: 1 - far,
        [`--${PREFIX}-stretch`]: toNumber(stretch, 3, 1, 4),
      }}
    >
      <div className={PREFIX} data-pointed={pointed !== null || undefined}>
        <div className={`${PREFIX}-lights`} aria-hidden="true">
          {items.map((item, i) => (
            <span
              key={i}
              data-on={i === active || undefined}
              style={{ [`--${PREFIX}-light`]: item.color ?? "#cbb9a3" } as CSSProperties}
            />
          ))}
        </div>
        <div className={`${PREFIX}-line`} aria-hidden="true" />

        <div className={`${PREFIX}-words`} aria-hidden="true">
          {items.map((item, i) => {
            const title = item.title ?? item.alt ?? "";
            return (
              <div key={i} className={`${PREFIX}-word`} data-on={i === active || undefined}>
                <span className={`${PREFIX}-count`}>
                  {String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                </span>
                <span className={`${PREFIX}-title`} style={titleVars(title)}>
                  {title}
                </span>
                {item.text ? <span className={`${PREFIX}-text`}>{item.text}</span> : null}
              </div>
            );
          })}
        </div>

        {/* biome-ignore lint/a11y/noStaticElementInteractions: arrow keys add to the buttons inside */}
        <div ref={ringRef} className={`${PREFIX}-ring`} onKeyDown={onKeyDown}>
          {items.map((item, i) => (
            <button
              key={i}
              type="button"
              className={cx(`${PREFIX}-item`, i === active && `${PREFIX}-active`)}
              style={place((i - first) / count, far, i === first ? 0.5 : 0)}
              aria-label={item.title ?? item.alt ?? `Picture ${i + 1}`}
              aria-description={item.text}
              aria-current={i === front || undefined}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setPointed(i);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setPointed(null);
              }}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) setPointed(i);
              }}
              onBlur={() => setPointed(null)}
              onClick={() => bring(i)}
            >
              <img src={item.src} alt="" draggable={false} decoding="async" />
            </button>
          ))}
        </div>
      </div>
    </EffectRoot>
  );
}
