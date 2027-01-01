"use client";

import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps } from "../core/types";
import { clamp, type Point, toNumber } from "../core/utils";
import { BLUE_GIANT, EMBER_MESA, FAR_LIGHT } from "./TiltCardsArt";
import { tiltCardsStyles } from "./TiltCardsStyles";

export interface TiltCard {
  title: string;
  /** A short line under the title. Left out when the box is small. */
  text?: string;
  /**
   * See-through pictures from far to near, all of the same size (3:4 fits best). The edges
   * are cropped by about 7%; the last one stands in front of the frame and is not cropped.
   */
  layers: readonly string[];
  /** Describes the picture for screen readers. */
  alt?: string;
  /** Renders the card as a link. */
  href?: string;
}

export interface TiltCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The cards. Two to five fit side by side; more scroll. */
  cards?: readonly TiltCard[];
  /** How far a card leans at its edge, in degrees (0–30). @default 16 */
  tilt?: number;
  /** How far apart the layers lie: 0 is a flat print, 2 a deep box. @default 1 */
  depth?: number;
  /** Colour behind the cards. @default "#c5cdec" */
  backdrop?: string;
  /** Let an unseen pointer wander over the cards until someone uses them. @default true */
  autoPlay?: boolean;
  /** Called when a card is clicked. */
  onSelect?: (card: TiltCard, index: number) => void;
}

const DEFAULT_CARDS: readonly TiltCard[] = [
  {
    title: "Ember Mesa",
    text: "Heat after the last light",
    alt: "A flowering cactus before red table mountains at sunset",
    layers: EMBER_MESA,
  },
  {
    title: "Far Light",
    text: "One lamp for the bay",
    alt: "A striped lighthouse on a rock above a violet sea",
    layers: FAR_LIGHT,
  },
  {
    title: "Blue Giant",
    text: "A slow song below",
    alt: "A blue whale gliding over a coral reef",
    layers: BLUE_GIANT,
  },
];

/** How the cards lean before anything moves, which is also the picture without motion. */
const POSES: ReadonlyArray<readonly [number, number, number]> = [
  [0.62, -0.3, 0.4],
  [-0.5, 0.36, 0.7],
  [-0.66, -0.34, 0.4],
];

interface Lean {
  x: number;
  y: number;
  vx: number;
  vy: number;
  up: number;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const vars = (x: number, y: number, up: number) => ({
  "--mxac-tilt-cards-x": x.toFixed(4),
  "--mxac-tilt-cards-y": y.toFixed(4),
  "--mxac-tilt-cards-up": up.toFixed(4),
});

/** Picture cards built from layers that slide apart in depth as the card tilts to the pointer. */
export function TiltCards({
  cards = DEFAULT_CARDS,
  tilt = 16,
  depth = 1,
  backdrop = "#c5cdec",
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: TiltCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLUListElement>(null);
  const [touched, setTouched] = useState(false);
  const pointerRef = useRef<Point | null>(null);
  const focusRef = useRef(-1);
  const state = useRef({ leans: [] as Lean[], boxes: [] as Box[], time: 0, calm: false });
  const deep = toNumber(depth, 1, 0, 2.5);
  const count = cards.length;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a different number of cards moves them all
  useEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const measure = () => {
      state.current.boxes = [...list.children].map((child) => {
        const item = child as HTMLElement;
        return {
          x: item.offsetLeft + item.offsetWidth / 2,
          y: item.offsetTop + item.offsetHeight / 2,
          width: item.offsetWidth,
          height: item.offsetHeight,
        };
      });
      state.current.calm = false;
    };
    measure();
    return observeResize(list, measure);
  }, [count]);

  const touring = autoPlay && !touched;
  useVisibleLoop(
    listRef,
    () => {
      const list = listRef.current;
      const { leans, boxes, calm } = state.current;
      if (!list || boxes.length === 0) return;
      const hand = pointerRef.current;
      const focused = focusRef.current;
      if (calm && !hand && focused < 0 && !touring) return;
      state.current.time += 1;
      const time = state.current.time;

      let goal = hand;
      if (!goal && focused >= 0) {
        // Without a pointer the focused card turns by itself, so its depth still shows.
        const box = boxes[focused];
        if (box) {
          goal = {
            x: box.x + Math.cos(time * 0.03) * box.width * 0.34,
            y: box.y + Math.sin(time * 0.03) * box.height * 0.3,
          };
        }
      } else if (!goal && touring) {
        const wide = list.clientWidth >= list.clientHeight;
        const along = 0.5 - 0.47 * Math.cos(time * 0.0125);
        const across = 0.5 + 0.3 * Math.sin(time * 0.034);
        goal = {
          x: list.clientWidth * (wide ? along : across),
          y: list.clientHeight * (wide ? across : along),
        };
      }

      let moving = false;
      boxes.forEach((box, index) => {
        const pose = POSES[index % POSES.length]!;
        leans[index] ??= { x: pose[0], y: pose[1], up: pose[2], vx: 0, vy: 0 };
        const lean = leans[index]!;
        let tx = 0;
        let ty = 0;
        let up = 0;
        if (goal) {
          const dx = (goal.x - box.x) / (box.width / 2);
          const dy = (goal.y - box.y) / (box.height / 2);
          const over = Math.abs(dx) <= 1.06 && Math.abs(dy) <= 1.04;
          // Cards nearby turn a little towards it too, so the row moves as one.
          const share = over ? 1 : 0.42;
          tx = clamp(dx, -1, 1) * share;
          ty = clamp(dy, -1, 1) * share;
          up = over ? 1 : 0;
        }
        lean.vx = (lean.vx + (tx - lean.x) * 0.026) * 0.82;
        lean.vy = (lean.vy + (ty - lean.y) * 0.026) * 0.82;
        lean.x += lean.vx;
        lean.y += lean.vy;
        lean.up += (up - lean.up) * 0.09;
        if (Math.abs(lean.vx) + Math.abs(lean.vy) + Math.abs(up - lean.up) > 0.0006) moving = true;
        const item = list.children[index] as HTMLElement | undefined;
        if (!item) return;
        for (const [name, value] of Object.entries(vars(lean.x, lean.y, lean.up))) {
          item.style.setProperty(name, value);
        }
      });
      state.current.calm = !moving;
    },
    { moving: !stopped },
  );

  const handlePointer = (event: PointerEvent<HTMLUListElement>) => {
    const list = event.currentTarget;
    const rect = list.getBoundingClientRect();
    pointerRef.current = {
      x:
        ((event.clientX - rect.left) / Math.max(1, rect.width)) * list.clientWidth +
        list.scrollLeft,
      y:
        ((event.clientY - rect.top) / Math.max(1, rect.height)) * list.clientHeight +
        list.scrollTop,
    };
    setTouched(true);
  };
  const handleLeave = () => {
    pointerRef.current = null;
    state.current.calm = false;
  };

  const many = count > 5;
  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Picture cards with depth"
      defaultRole="group"
      styles={tiltCardsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-tilt-cards-backdrop": backdrop,
        "--mxac-tilt-cards-n": Math.max(1, count),
        "--mxac-tilt-cards-tilt": toNumber(tilt, 16, 0, 30),
        "--mxac-tilt-cards-depth": deep,
      }}
    >
      <div className="mxac-tilt-cards" data-many={many || undefined}>
        <ul
          className={many ? "mxac-tilt-cards-list" : "mxac-tilt-cards-list mxac-follows-pointer"}
          ref={listRef}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={handleLeave}
          onPointerCancel={handleLeave}
        >
          {cards.map((card, index) => {
            const pose = POSES[index % POSES.length]!;
            const inside = card.layers.length > 1 ? card.layers.slice(0, -1) : card.layers;
            const front = card.layers.length > 1 ? card.layers[card.layers.length - 1] : undefined;
            const shared = {
              className: "mxac-tilt-cards-card",
              onClick: () => onSelect?.(card, index),
              onFocus: (event: { currentTarget: Element }) => {
                if (!event.currentTarget.matches(":focus-visible")) return;
                focusRef.current = index;
                setTouched(true);
              },
              onBlur: () => {
                focusRef.current = -1;
                state.current.calm = false;
              },
            };
            const content: ReactNode = (
              <>
                <span className="mxac-tilt-cards-window">
                  {inside.map((src, at) => (
                    <img
                      // The place in the stack is what a layer is
                      key={at}
                      className="mxac-tilt-cards-layer"
                      src={src}
                      alt={at === 0 ? (card.alt ?? "") : ""}
                      draggable={false}
                      style={
                        {
                          // The farthest layer slides about as far as its cropped edge allows.
                          "--mxac-tilt-cards-deep": (
                            deep *
                            0.82 *
                            (1 - at / Math.max(1, inside.length - 0.4))
                          ).toFixed(3),
                        } as CSSProperties
                      }
                    />
                  ))}
                  <span className="mxac-tilt-cards-veil" />
                  <span className="mxac-tilt-cards-glare" />
                  <span className="mxac-tilt-cards-sheen" />
                  <span className="mxac-tilt-cards-rim" />
                </span>
                {front ? (
                  <img
                    className="mxac-tilt-cards-layer mxac-tilt-cards-front"
                    src={front}
                    alt=""
                    draggable={false}
                  />
                ) : null}
                <span className="mxac-tilt-cards-copy">
                  <span className="mxac-tilt-cards-title">{card.title}</span>
                  {card.text ? <span className="mxac-tilt-cards-text">{card.text}</span> : null}
                </span>
              </>
            );
            return (
              <li
                className="mxac-tilt-cards-item"
                key={`${index}-${card.title}`}
                style={vars(pose[0], pose[1], pose[2]) as CSSProperties}
              >
                <span className="mxac-tilt-cards-ground" aria-hidden="true" />
                {card.href ? (
                  <a {...shared} href={card.href} draggable={false}>
                    {content}
                  </a>
                ) : (
                  <button {...shared} type="button">
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </EffectRoot>
  );
}
