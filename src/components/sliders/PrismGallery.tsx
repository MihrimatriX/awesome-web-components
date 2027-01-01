"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type ImageItem, SCENE_NAMES, sceneItems } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, TAU, toInt, toNumber } from "../core/utils";
import { styles } from "./PrismGalleryStyles";

export interface PrismGalleryItem extends ImageItem {
  /** Light on the floor and inside the prism while this picture is in front. Defaults to a cool blue. */
  color?: string;
}

export interface PrismGalleryProps extends BaseProps {
  /** Pictures with `src`, `alt`, `title`, `text` and `color`, one per side. @default eight drawn landscapes */
  items?: PrismGalleryItem[];
  /** Index of the picture in front, when the parent controls it. Pair it with `onIndexChange`. */
  index?: number;
  /** First picture in front when the component keeps its own state. @default 0 */
  defaultIndex?: number;
  /** Called with the index of the picture that is coming to the front. */
  onIndexChange?: (index: number) => void;
  /** Turn slowly until someone drags, clicks or brings the keyboard in. It lines up under the mouse. @default true */
  autoPlay?: boolean;
  /** How far the prism is seen from above, in degrees (0-25). @default 11 */
  pitch?: number;
  /** Mirror the prism on the floor. @default true */
  reflection?: boolean;
  /** Colour of the frames and the rim. @default "#f4f0ea" */
  frameColor?: string;
}

const PREFIX = "mxac-prism-gallery";
/** Sides that pass per second while nobody touches the prism. */
const CRUISE = 0.34;
/** Stiffness of the glide after a throw and of the turn to a chosen side. */
const GLIDE = 2.6;
const TURN = 7;
const FALLBACK = "#5b7fd6";

const COLORS: Record<string, string> = {
  fjord: "#3fa3c9",
  dunes: "#f08a3c",
  forest: "#3fae7c",
  aurora: "#27b3a4",
  coast: "#3db3f2",
  city: "#b455cf",
  canyon: "#e0525f",
  meadow: "#8ccb45",
};
const DEFAULT_ITEMS: PrismGalleryItem[] = sceneItems(8, 520, 520).map((item, index) => ({
  ...item,
  color: COLORS[SCENE_NAMES[index] ?? ""],
}));

const wrap = (value: number, count: number) => ((value % count) + count) % count;
/** Shortest way to a side, in sides. */
const shortest = (by: number, count: number) => wrap(by + count / 2, count) - count / 2;

const drumTransform = (at: number, sides: number) =>
  `rotateY(${((-at * 360) / sides).toFixed(3)}deg)`;

/** Darkness of a side: the light comes from where the viewer stands. */
function shadeOf(side: number, at: number, sides: number): string {
  const facing = Math.cos(((side - at) / sides) * TAU);
  return clamp(0.82 * (1 - facing) ** 0.8, 0, 0.82).toFixed(3);
}

/** A closed prism with a picture on every side turns over a polished floor; throw it and it glides to the next side. */
export function PrismGallery({
  items = DEFAULT_ITEMS,
  index,
  defaultIndex = 0,
  onIndexChange,
  autoPlay = true,
  pitch = 11,
  reflection = true,
  frameColor = "#f4f0ea",
  paused,
  respectReducedMotion,
  ...rest
}: PrismGalleryProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const count = items.length;
  const many = count > 1;
  // One or two pictures go round more than once: a prism needs three sides.
  const sides = count === 0 ? 0 : count < 3 ? 4 : count;
  const last = Math.max(0, count - 1);

  const [first] = useState(() => toInt(index ?? defaultIndex, 0, 0, last));
  const [front, setFront] = useState(first);
  const active = front < count ? front : 0;
  const [touring, setTouring] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [resting, setResting] = useState(true);
  const cruising = autoPlay && touring && !hovered && !stopped && many;

  const drumRef = useRef<HTMLDivElement>(null);
  // Counts sides and never wraps, so turning on always takes the short way.
  const motion = useRef({ at: first, speed: 0, goal: first, stiff: TURN });
  const drag = useRef({
    id: -1,
    x: 0,
    from: 0,
    unit: 1,
    lastX: 0,
    lastTime: 0,
    speed: 0,
    moved: false,
  });

  const draw = () => {
    const drum = drumRef.current;
    if (!drum) return;
    const { at } = motion.current;
    drum.style.transform = drumTransform(at, sides);
    for (const node of drum.querySelectorAll<HTMLElement>(`.${PREFIX}-shade`)) {
      const shade = shadeOf(Number(node.dataset.side), at, sides);
      if (node.style.opacity !== shade) node.style.opacity = shade;
    }
  };

  /** Tells React and the parent which picture is in front, once per change. */
  const arrive = (position: number) => {
    const next = wrap(Math.round(position), Math.max(1, count));
    if (next === active) return;
    setFront(next);
    onIndexChange?.(next);
  };

  const step = () => {
    const state = motion.current;
    if (drag.current.moved) return;
    if (cruising) {
      state.speed += (CRUISE - state.speed) * 0.03;
      state.at += state.speed / 60;
      state.goal = Math.round(state.at);
      // A parent in control hears about it, but the slow turn does not wait for its answer.
      arrive(state.at);
      draw();
      return;
    }
    // Critically damped: a throw runs out without swinging back.
    const pull = state.stiff ** 2 * (state.goal - state.at) - 2 * state.stiff * state.speed;
    state.speed += pull / 60;
    state.at += state.speed / 60;
    if (Math.abs(state.goal - state.at) < 0.0006 && Math.abs(state.speed) < 0.004) {
      state.at = state.goal;
      state.speed = 0;
      setResting(true);
    }
    draw();
  };
  useVisibleLoop(drumRef, step, { moving: !stopped && (cruising || !resting) });

  const turnTo = (goal: number, stiff = TURN) => {
    const state = motion.current;
    state.goal = goal;
    state.stiff = stiff;
    arrive(goal);
    if (stopped) {
      state.at = goal;
      state.speed = 0;
      draw();
    } else setResting(false);
  };
  const latest = useLatest({ draw, turnTo });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new set of sides needs new angles and shades
  useLayoutEffect(() => latest.current.draw(), [items, sides, latest]);

  // With another number of sides the same position shows another picture, so start from the front one.
  const counted = useRef(count);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new number of pictures moves the prism
  useLayoutEffect(() => {
    if (counted.current === count) return;
    counted.current = count;
    const next = index === undefined ? active : toInt(index, 0, 0, last);
    Object.assign(motion.current, { at: next, goal: next, speed: 0 });
    setFront(next);
    latest.current.draw();
  }, [count]);

  // The slow turn ended under the pointer or the keyboard: line the nearest side up.
  const wasCruising = useRef(false);
  useEffect(() => {
    if (wasCruising.current && !cruising && !stopped && !drag.current.moved) {
      latest.current.turnTo(Math.round(motion.current.at + 0.12), 4);
    }
    wasCruising.current = cruising;
  }, [cruising, stopped, latest]);

  // Runs when the parent picks another picture, and when a turn it did not agree to has ended.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the picture in front is only compared here
  useEffect(() => {
    if (index === undefined || !many) return;
    const wanted = toInt(index, 0, 0, last);
    if (wanted === active) return;
    setTouring(false);
    wasCruising.current = false;
    const from = Math.round(motion.current.goal);
    latest.current.turnTo(from + Math.round(shortest(wanted - wrap(from, count), count)));
  }, [index, resting]);

  const move = (by: number) => {
    if (!many) return;
    const goal = Math.round(motion.current.goal) + by;
    setTouring(false);
    wasCruising.current = false;
    turnTo(goal);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || !many) return;
    const face = drumRef.current?.firstElementChild as HTMLElement | null;
    // The front side follows the finger: one side is this many pixels of its path.
    const width = face?.offsetWidth ?? 200;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      from: motion.current.at,
      unit: (width / (2 * Math.tan(Math.PI / sides))) * (TAU / sides),
      lastX: event.clientX,
      lastTime: event.timeStamp,
      speed: 0,
      moved: false,
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (event.pointerId !== state.id) return;
    const dx = event.clientX - state.x;
    if (!state.moved) {
      if (Math.abs(dx) < 6) return;
      state.moved = true;
      // Catch a prism that is still turning.
      state.from = motion.current.at;
      state.x = event.clientX;
      state.lastX = event.clientX;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "true";
      setTouring(false);
      return;
    }
    const elapsed = Math.max(1, event.timeStamp - state.lastTime);
    const speed = ((state.lastX - event.clientX) / state.unit / elapsed) * 1000;
    state.speed += (speed - state.speed) * Math.min(1, elapsed / 40);
    state.lastX = event.clientX;
    state.lastTime = event.timeStamp;
    motion.current.at = state.from - dx / state.unit;
    motion.current.goal = motion.current.at;
    arrive(motion.current.at);
    draw();
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (event.pointerId !== state.id) return;
    state.id = -1;
    if (!state.moved) return;
    delete event.currentTarget.dataset.dragging;
    state.moved = false;
    swallow.current = true;
    window.setTimeout(() => {
      swallow.current = false;
    });
    wasCruising.current = false;
    const held = event.timeStamp - state.lastTime > 90;
    const speed = held ? 0 : clamp(state.speed, -16, 16);
    motion.current.speed = speed;
    // Where the throw would run out by itself, moved to the nearest whole side.
    turnTo(Math.round(motion.current.at + speed / GLIDE), Math.abs(speed) > 0.8 ? GLIDE : TURN);
  };
  /** True for the click that follows a drag. */
  const swallow = useRef(false);

  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    move(by);
  };

  const corners = Array.from({ length: sides }, (_, i) => {
    const angle = ((i + 0.5) / sides) * TAU;
    return `${(50 + 50 * Math.sin(angle)).toFixed(2)}% ${(50 + 50 * Math.cos(angle)).toFixed(2)}%`;
  }).join(", ");
  const current = items[active];
  const title = current?.title ?? current?.alt ?? "";

  const renderSide = (i: number, mirror: boolean) => {
    const item = items[i % count]!;
    return (
      <div
        key={`${mirror}${i}`}
        className={mirror ? `${PREFIX}-side ${PREFIX}-mirror` : `${PREFIX}-side`}
        style={{ [`--${PREFIX}-angle`]: `${((i * 360) / sides).toFixed(3)}deg` } as CSSProperties}
        aria-hidden={mirror || i % count !== active || undefined}
        onClick={
          mirror ? undefined : () => move(Math.round(shortest(i - motion.current.goal, sides)))
        }
      >
        <div className={`${PREFIX}-plate`}>
          <img
            src={item.src}
            alt={mirror ? "" : (item.alt ?? "")}
            draggable={false}
            decoding="async"
          />
        </div>
        <div
          className={`${PREFIX}-shade`}
          data-side={i}
          style={{ opacity: shadeOf(i, first, sides) }}
        />
      </div>
    );
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={480}
      label="Picture prism"
      aria-roledescription="carousel"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`--${PREFIX}-glow`]: current?.color ?? FALLBACK,
        [`--${PREFIX}-frame`]: frameColor,
        [`--${PREFIX}-pitch`]: `${-toNumber(pitch, 11, 0, 25)}deg`,
        // Distances from the axis, in widths of one side: to its middle and to its edge.
        [`--${PREFIX}-in`]: sides ? (0.5 / Math.tan(Math.PI / sides)).toFixed(4) : 0.5,
        [`--${PREFIX}-out`]: sides ? (0.5 / Math.sin(Math.PI / sides)).toFixed(4) : 0.5,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: dragging and arrow keys add to the buttons inside */}
      <div
        className={PREFIX}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) => {
          // A picture must not turn away while the keyboard is on the buttons.
          if (event.target.matches(":focus-visible")) setTouring(false);
        }}
        onClickCapture={(event) => {
          if (!swallow.current) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <div className={`${PREFIX}-haze`} />
        <div className={`${PREFIX}-scene`}>
          <div className={`${PREFIX}-tilt`}>
            <div className={`${PREFIX}-pool`} />
            <div
              ref={drumRef}
              className={`${PREFIX}-drum`}
              style={{ transform: drumTransform(first, Math.max(1, sides)) }}
            >
              {Array.from({ length: sides }, (_, i) => renderSide(i, false))}
              {reflection ? Array.from({ length: sides }, (_, i) => renderSide(i, true)) : null}
              {sides ? (
                <div
                  className={`${PREFIX}-lid`}
                  style={{ [`--${PREFIX}-corners`]: `polygon(${corners})` } as CSSProperties}
                >
                  <span />
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className={`${PREFIX}-label`}>
          <div key={active} className={`${PREFIX}-name`} aria-hidden="true">
            <span>{title}</span>
            {current?.text ? <span>{current.text}</span> : null}
          </div>
          {many ? (
            <div className={`${PREFIX}-controls`}>
              <span aria-hidden="true">
                {active + 1}/{count}
              </span>
              <button type="button" aria-label="Previous picture" onClick={() => move(-1)}>
                <Icon name="chevronLeft" strokeWidth={2.2} />
              </button>
              <button type="button" aria-label="Next picture" onClick={() => move(1)}>
                <Icon name="chevronRight" strokeWidth={2.2} />
              </button>
            </div>
          ) : null}
        </div>
        <div className={`${PREFIX}-status`} aria-live={cruising ? "off" : "polite"}>
          {count ? `${active + 1} of ${count}: ${title}` : null}
        </div>
      </div>
    </EffectRoot>
  );
}
