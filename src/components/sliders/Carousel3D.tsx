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
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import { type Loop, runLoop } from "../core/loop";
import { observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { clamp, toInt, toNumber } from "../core/utils";
import { styles } from "./Carousel3DStyles";

export interface Carousel3DItem extends ImageItem {
  /** Light behind the cards while this one is in front. Defaults to a neutral blue. */
  color?: string;
  /** Turns the front card into a link. */
  href?: string;
}

export interface Carousel3DProps extends BaseProps {
  /** Pictures with `src`, `alt`, `title` and an optional `color` and `href`. @default eight drawn landscapes */
  items?: Carousel3DItem[];
  /** Index of the front card, when the parent controls it. Pair it with `onIndexChange`. */
  index?: number;
  /** First front card when the component keeps its own state. @default 0 */
  defaultIndex?: number;
  /** Called with the index of the card that is coming to the front. */
  onIndexChange?: (index: number) => void;
  /** Turn by itself until someone drags, clicks or brings the keyboard in. It waits under the mouse. @default true */
  autoPlay?: boolean;
  /** How far the side cards turn, in degrees (0-75). Negative values turn them outwards. @default 48 */
  tilt?: number;
  /** Mirror the cards on the floor. @default true */
  reflection?: boolean;
}

const PREFIX = "mxac-carousel-3d";
const AUTO_DELAY = 2600;
/** Spring that brings a card to the front: quick, with a barely visible overshoot. */
const SPRING = 9.2;
const DAMPING = 0.84;

const COLORS: Record<string, string> = {
  fjord: "#3f8ca8",
  dunes: "#d98344",
  forest: "#4a9a73",
  aurora: "#249a8e",
  coast: "#3aa0d8",
  city: "#a8459a",
  canyon: "#c4515a",
  meadow: "#7fae4c",
};
const DEFAULT_ITEMS: Carousel3DItem[] = sceneItems(8, 480, 640).map((item, index) => ({
  ...item,
  color: COLORS[SCENE_NAMES[index] ?? ""],
}));

const wrap = (value: number, count: number) => ((value % count) + count) % count;

/** Shortest way from `position` to a card, in cards, on an endless ring of `total`. */
function ringOffset(card: number, position: number, total: number): number {
  return wrap(card - position + total / 2, total) - total / 2;
}

function cardStyle(offset: number, total: number, tilt: number): CSSProperties {
  const far = Math.abs(offset);
  const side = Math.sign(offset);
  const step = Math.min(1, far);
  // Leaves the middle softly, then the turn is done within one card.
  const turned = step * step * (3 - 2 * step);
  // Cards past the first neighbour stand closer together.
  const beyond = Math.max(0, far - 1);
  const z = -(turned * 0.62 + beyond * 0.3);
  // A card on its own has no far side to fade out on.
  const edge = total > 1 ? Math.min(total / 2, 4.4) : 1;
  const w = `var(--${PREFIX}-card)`;
  return {
    transform: `perspective(calc(${w} * 4)) translate3d(calc(var(--${PREFIX}-gap) * ${(side * step).toFixed(4)} + var(--${PREFIX}-rest) * ${(side * beyond).toFixed(4)}), 0, calc(${w} * ${z.toFixed(4)})) rotateY(${(-side * turned * tilt).toFixed(3)}deg)`,
    zIndex: 100 - Math.round(far * 10),
    opacity: clamp((edge - far) / 0.9, 0, 1).toFixed(3),
    visibility: far < edge ? "visible" : "hidden",
    filter: `brightness(${(1 - Math.min(0.62, turned * 0.3 + beyond * 0.14)).toFixed(3)})`,
  };
}

/** Names slide past each other in the bar; only the one near the middle can be read. */
function nameStyle(offset: number): CSSProperties {
  const far = Math.abs(offset);
  return {
    transform: `translateX(${(offset * 5.5).toFixed(3)}em)`,
    opacity: clamp(1 - far * 1.9, 0, 1).toFixed(3),
    visibility: far < 0.55 ? "visible" : "hidden",
  };
}

const glowStyle = (offset: number): CSSProperties => ({
  opacity: clamp(1 - Math.abs(offset), 0, 1).toFixed(3),
});

function applyStyle(node: Element | undefined, style: CSSProperties) {
  if (node instanceof HTMLElement) Object.assign(node.style, style);
}

/** Picture cards on an endless ring in perspective: one upright in front, the rest turning away. */
export function Carousel3D({
  items = DEFAULT_ITEMS,
  index,
  defaultIndex = 0,
  onIndexChange,
  autoPlay = true,
  tilt = 48,
  reflection = true,
  paused,
  respectReducedMotion,
  ...rest
}: Carousel3DProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const count = items.length;
  const last = Math.max(0, count - 1);
  // A short list goes round more than once, or the ring would show a gap at the back.
  const total = count > 1 ? count * Math.ceil(7 / count) : count;
  const cards = Array.from({ length: total }, (_, i) => items[i % count]!);
  const turn = toNumber(tilt, 48, -75, 75);

  const [first] = useState(() => toInt(index ?? defaultIndex, 0, 0, last));
  /** The card in front, copies included; `active` is the picture it shows. */
  const [front, setFront] = useState(first);
  const active = front < total ? front % Math.max(1, count) : 0;
  const [touring, setTouring] = useState(true);
  const [hovered, setHovered] = useState(false);

  const cardsRef = useRef<HTMLDivElement>(null);
  const namesRef = useRef<HTMLDivElement>(null);
  const glowsRef = useRef<HTMLDivElement>(null);
  const loopRef = useRef<Loop | null>(null);

  // Positions count cards and never wrap, so turning on always takes the short way.
  const motion = useRef({ at: first, speed: 0, target: first, moving: false });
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
    const { at } = motion.current;
    for (let i = 0; i < total; i += 1) {
      applyStyle(cardsRef.current?.children[i], cardStyle(ringOffset(i, at, total), total, turn));
    }
    for (let i = 0; i < count; i += 1) {
      const offset = ringOffset(i, at, count);
      applyStyle(namesRef.current?.children[i], nameStyle(offset));
      applyStyle(glowsRef.current?.children[i], glowStyle(offset));
    }
  };

  const step = () => {
    const state = motion.current;
    const pull = SPRING * SPRING * (state.target - state.at) - 2 * DAMPING * SPRING * state.speed;
    state.speed += pull / 60;
    state.at += state.speed / 60;
    if (Math.abs(state.target - state.at) < 0.0006 && Math.abs(state.speed) < 0.01) {
      state.at = state.target;
      state.speed = 0;
      state.moving = false;
    }
    draw();
  };

  const settle = (target: number) => {
    const state = motion.current;
    state.target = target;
    if (stopped) {
      state.at = target;
      state.speed = 0;
      state.moving = false;
      draw();
      return;
    }
    state.moving = true;
    loopRef.current?.wake();
  };

  /** Turns to a whole position and reports the card there. */
  const turnTo = (target: number) => {
    const next = wrap(target, count);
    if (next !== active) {
      onIndexChange?.(next);
      // The parent decides; the effect below turns the ring once it agrees.
      if (index !== undefined) {
        motion.current.target = target;
        window.setTimeout(() => latest.current.agree());
        return;
      }
    }
    setFront(wrap(target, total));
    settle(target);
  };

  /** Goes where the `index` prop says, by the shortest way from the current target. */
  const agree = () => {
    if (index === undefined) return;
    const next = toInt(index, 0, 0, last);
    const { target } = motion.current;
    const goal = target + Math.round(ringOffset(next, wrap(target, count), count));
    setFront(wrap(goal, total));
    settle(goal);
  };

  const latest = useLatest({ step, draw, turnTo, agree, stopped });

  useEffect(() => {
    const loop = runLoop(() => latest.current.step(), {
      isActive: () => motion.current.moving,
      warmup: 0,
    });
    loopRef.current = loop;
    return () => {
      loop.stop();
      loopRef.current = null;
    };
  }, [latest]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a ring of another length starts from its own front card
  useLayoutEffect(() => {
    const state = motion.current;
    if (wrap(state.target, Math.max(1, total)) === front) return;
    setFront(active);
    Object.assign(state, { at: active, target: active, speed: 0, moving: false });
  }, [total]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props change the picture of a ring at rest
  useLayoutEffect(() => {
    latest.current.draw();
  }, [items, total, turn, latest]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the parent picks another card
  useEffect(() => {
    latest.current.agree();
  }, [index, latest]);

  useEffect(() => {
    const state = motion.current;
    if (!stopped || !state.moving) return;
    state.at = state.target;
    state.speed = 0;
    state.moving = false;
    latest.current.draw();
  }, [stopped, latest]);

  const tour = autoPlay && touring && !hovered && !stopped && count > 1;
  useEffect(() => {
    const node = cardsRef.current;
    if (!node || !tour) return undefined;
    let timer = 0;
    const stop = observeVisibility(node, (visible) => {
      window.clearInterval(timer);
      if (!visible) return;
      timer = window.setInterval(() => {
        if (!document.hidden) latest.current.turnTo(motion.current.target + 1);
      }, AUTO_DELAY);
    });
    return () => {
      stop();
      window.clearInterval(timer);
    };
  }, [tour, latest]);

  const move = (by: number) => {
    setTouring(false);
    if (count > 1) turnTo(motion.current.target + by);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || count < 2) return;
    setTouring(false);
    const unit = (cardsRef.current?.children[0] as HTMLElement | undefined)?.offsetWidth ?? 200;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      from: motion.current.at,
      unit: unit * 1.05,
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
      // Catch a ring that is still turning.
      state.from = motion.current.at;
      state.x = event.clientX;
      state.lastX = event.clientX;
      motion.current.moving = false;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "true";
      return;
    }
    const elapsed = Math.max(1, event.timeStamp - state.lastTime);
    const speed = ((state.lastX - event.clientX) / state.unit / elapsed) * 1000;
    state.speed += (speed - state.speed) * Math.min(1, elapsed / 40);
    state.lastX = event.clientX;
    state.lastTime = event.timeStamp;
    motion.current.at = state.from - dx / state.unit;
    draw();
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (event.pointerId !== state.id) return;
    state.id = -1;
    if (!state.moved) return;
    delete event.currentTarget.dataset.dragging;
    // The click that follows a drag still has to be swallowed.
    window.setTimeout(() => {
      state.moved = false;
    });
    const resting = event.timeStamp - state.lastTime > 90;
    const speed = resting ? 0 : clamp(state.speed, -14, 14);
    motion.current.speed = speed;
    turnTo(Math.round(motion.current.at + speed * 0.24));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") move(1);
    else if (event.key === "ArrowLeft") move(-1);
    else return;
    event.preventDefault();
  };

  const current = items[active];
  const name = (item: Carousel3DItem | undefined) => item?.title ?? item?.alt ?? "";
  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="3D picture carousel"
      aria-roledescription="carousel"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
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
          // A card must not turn away while the keyboard is on it.
          if (event.target.matches(":focus-visible")) setTouring(false);
        }}
        onClickCapture={(event) => {
          if (!drag.current.moved) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <div className={`${PREFIX}-glows`} ref={glowsRef} aria-hidden="true">
          {items.map((item, i) => (
            <span
              key={i}
              style={
                {
                  ...glowStyle(ringOffset(i, first, count)),
                  [`--${PREFIX}-glow`]: item.color ?? "#4a6fa5",
                } as CSSProperties
              }
            />
          ))}
        </div>
        <div className={`${PREFIX}-floor`} />

        <div className={`${PREFIX}-cards`} ref={cardsRef}>
          {cards.map((item, i) => {
            const inFront = i === front;
            return (
              <div
                key={i}
                className={`${PREFIX}-card`}
                style={cardStyle(ringOffset(i, first, total), total, turn)}
                aria-hidden={inFront ? undefined : true}
                onClick={() => move(Math.round(ringOffset(i, motion.current.target, total)))}
              >
                <div className={`${PREFIX}-face`}>
                  {item.href ? (
                    <a
                      href={item.href}
                      aria-label={name(item)}
                      draggable={false}
                      tabIndex={inFront ? undefined : -1}
                      onClick={(event) => {
                        if (!inFront) event.preventDefault();
                      }}
                    >
                      <img src={item.src} alt={item.alt ?? ""} draggable={false} decoding="async" />
                    </a>
                  ) : (
                    <img src={item.src} alt={item.alt ?? ""} draggable={false} decoding="async" />
                  )}
                </div>
                {reflection ? (
                  <div className={`${PREFIX}-mirror`} aria-hidden="true">
                    <div>
                      <img src={item.src} alt="" draggable={false} decoding="async" />
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className={`${PREFIX}-bar`}>
          <button
            type="button"
            className={`${PREFIX}-arrow`}
            aria-label="Previous card"
            hidden={count < 2}
            onClick={() => move(-1)}
          >
            <Icon name="chevronLeft" strokeWidth={2.2} />
          </button>
          <div className={`${PREFIX}-names`} ref={namesRef} aria-hidden="true">
            {items.map((item, i) => (
              <span key={i} style={nameStyle(ringOffset(i, first, count))}>
                {name(item)}
              </span>
            ))}
          </div>
          <button
            type="button"
            className={`${PREFIX}-arrow`}
            aria-label="Next card"
            hidden={count < 2}
            onClick={() => move(1)}
          >
            <Icon name="chevronRight" strokeWidth={2.2} />
          </button>
        </div>
        <div className={`${PREFIX}-status`} aria-live={tour ? "off" : "polite"}>
          {count ? `${active + 1} of ${count}: ${name(current)}` : null}
        </div>
      </div>
    </EffectRoot>
  );
}
