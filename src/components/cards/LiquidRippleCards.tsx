"use client";

import { type MouseEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { type ImageItem, sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { observeResize, observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { clamp, cx, type Point, seededRandom, toNumber } from "../core/utils";
import { liquidRippleCardsStyles } from "./LiquidRippleCardsStyles";
import { createWater, type Water } from "./LiquidRippleCardsWater";

export interface LiquidRippleCard extends ImageItem {
  title: string;
  /** Renders the card as a link. */
  href?: string;
}

export interface LiquidRippleCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The cards. Three or four fit side by side; more scroll. */
  cards?: readonly LiquidRippleCard[];
  /** How strongly the waves bend the picture (0–3). @default 1 */
  strength?: number;
  /** How quickly the water settles: 0.2 stays restless for long, 3 stops almost at once. @default 1 */
  calm?: number;
  /** Colour behind the cards. @default "#d9e6ea" */
  backdrop?: string;
  /** Drop a stone now and then until someone touches the water. @default true */
  autoPlay?: boolean;
  /** Called when a card is clicked. */
  onSelect?: (card: LiquidRippleCard, index: number) => void;
}

const DEFAULT_CARDS: readonly LiquidRippleCard[] = [
  {
    src: sceneImage("coast", 720, 800),
    alt: "Turquoise sea below soft clouds",
    title: "Still Coast",
    text: "Warm sand, slow tide",
  },
  {
    src: sceneImage("city", 720, 800),
    alt: "City skyline at dusk",
    title: "Violet Hour",
    text: "Every window awake",
  },
  {
    src: sceneImage("forest", 720, 800),
    alt: "Misty pine forest in the morning",
    title: "Pine Morning",
    text: "Mist between the trees",
  },
];

/** Steps between two stones of the demo. */
const DEMO_STEPS = 46;

interface PointerState extends Point {
  index: number;
}

/** Cards whose pictures behave like water: the pointer stirs them and a click drops a stone. */
export function LiquidRippleCards({
  cards = DEFAULT_CARDS,
  strength = 1,
  calm = 1,
  backdrop = "#d9e6ea",
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: LiquidRippleCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const waterRef = useRef<Water | null>(null);
  const lastRef = useRef<PointerState | null>(null);
  const [touched, setTouched] = useState(false);
  const live = useLatest({
    strength: toNumber(strength, 1, 0, 3),
    calm: toNumber(calm, 1, 0.1, 4),
    stopped,
    sources: cards.map((card) => card.src),
  });
  const sources = cards.map((card) => card.src).join("\n");

  // biome-ignore lint/correctness/useExhaustiveDependencies: new pictures need new water
  useEffect(() => {
    const stage = stageRef.current;
    const list = listRef.current;
    if (!stage || !list) return undefined;
    let water: Water | null = null;
    let settle: ReturnType<typeof setTimeout> | undefined;

    // A still card shows rings caught halfway, each a little different.
    const freeze = (index: number) => {
      water?.drop(index, 0.36 + ((index * 0.31) % 0.4), 0.42 + ((index * 0.23) % 0.3));
      water?.pose(13);
    };
    const canvases = [...list.querySelectorAll("canvas")];
    const stopVisibility = observeVisibility(stage, (visible) => {
      // Made on first sight: a long page does not pay for water nobody scrolled to.
      if (!visible || water) return;
      water = createWater(
        canvases.map((canvas, index) => ({ canvas, src: live.current.sources[index] ?? "" })),
        () => live.current,
        (index) => {
          if (live.current.stopped) freeze(index);
        },
      );
      waterRef.current = water;
    });
    const stopResize = observeResize(list, () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        water?.resize();
        if (live.current.stopped) for (const index of canvases.keys()) freeze(index);
      }, 150);
    });
    return () => {
      stopVisibility();
      stopResize();
      clearTimeout(settle);
      water?.dispose();
      waterRef.current = null;
    };
  }, [sources, live]);

  const bend = toNumber(strength, 1, 0, 3);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a stopped surface has no loop to pick this up
  useEffect(() => {
    if (live.current.stopped) waterRef.current?.repaint();
  }, [bend, live]);

  const demo = useRef({ wait: 8, next: 0, random: seededRandom(5) });
  const touring = autoPlay && !touched;
  useVisibleLoop(
    listRef,
    () => {
      const water = waterRef.current;
      if (!water) return;
      const tour = demo.current;
      if (touring) {
        tour.wait -= 1;
        if (tour.wait <= 0) {
          // Steps of two visit 0, 2, 1 of three cards: neighbours never move in turn.
          const index =
            (tour.next * 2) % (cards.length % 2 === 0 ? cards.length + 1 : cards.length || 1);
          const weight = 0.75 + tour.random() * 0.35;
          water.drop(index, 0.22 + tour.random() * 0.56, 0.24 + tour.random() * 0.5, weight);
          tour.next += 1;
          tour.wait = tour.next < 3 ? 22 : DEMO_STEPS;
        }
      }
      water.step();
    },
    { moving: !stopped },
  );

  const place = (event: { clientX: number; clientY: number; currentTarget: Element }): Point => {
    const tray = event.currentTarget.querySelector("canvas") ?? event.currentTarget;
    const rect = tray.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
      y: clamp((event.clientY - rect.top) / Math.max(1, rect.height), 0, 1),
    };
  };

  const handleMove = (event: PointerEvent, index: number) => {
    if (stopped) return;
    setTouched(true);
    const point = { ...place(event), index };
    const last = lastRef.current;
    if (last?.index === index) waterRef.current?.stir(index, last, point);
    lastRef.current = point;
    waterRef.current?.press(point);
  };
  const handleLeave = () => {
    lastRef.current = null;
    waterRef.current?.press(null);
  };
  const handleClick = (event: MouseEvent, card: LiquidRippleCard, index: number) => {
    setTouched(true);
    if (!stopped) {
      // `detail` is 0 for Enter and Space: the stone then falls in the middle.
      const point = event.detail > 0 ? place(event) : { x: 0.5, y: 0.5 };
      waterRef.current?.drop(index, point.x, point.y, 1.15);
    }
    onSelect?.(card, index);
  };

  const scrolls = cards.length > 4;
  // Side by side in a narrow box these get too slim for the second line.
  const many = cards.length > 2;
  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Picture cards with a water surface"
      defaultRole="group"
      styles={liquidRippleCardsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ "--mxac-liquid-ripple-cards-backdrop": backdrop }}
    >
      <div
        className="mxac-liquid-ripple-cards"
        ref={stageRef}
        data-many={many || undefined}
        data-four={cards.length === 4 || undefined}
        data-lines={cards.some((card) => card.text) || undefined}
      >
        <ul className="mxac-liquid-ripple-cards-list" ref={listRef}>
          {cards.map((card, index) => {
            const shared = {
              className: cx("mxac-liquid-ripple-cards-card", !scrolls && "mxac-follows-pointer"),
              onPointerMove: (event: PointerEvent) => handleMove(event, index),
              onPointerLeave: handleLeave,
              onPointerCancel: handleLeave,
              onClick: (event: MouseEvent) => handleClick(event, card, index),
              onFocus: (event: { currentTarget: Element }) => {
                if (!event.currentTarget.matches(":focus-visible")) return;
                setTouched(true);
                if (!stopped) waterRef.current?.drop(index, 0.5, 0.5, 0.6);
              },
            };
            const content = (
              <>
                <span className="mxac-liquid-ripple-cards-tray">
                  <img
                    className="mxac-liquid-ripple-cards-picture"
                    src={card.src}
                    alt={card.alt ?? ""}
                    draggable={false}
                  />
                  <canvas className="mxac-liquid-ripple-cards-water" />
                </span>
                <span className="mxac-liquid-ripple-cards-copy">
                  <span className="mxac-liquid-ripple-cards-title">{card.title}</span>
                  {card.text ? (
                    <span className="mxac-liquid-ripple-cards-text">{card.text}</span>
                  ) : null}
                </span>
              </>
            );
            return (
              <li className="mxac-liquid-ripple-cards-item" key={`${index}-${card.title}`}>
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
