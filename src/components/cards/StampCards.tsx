"use client";

import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps, SpeedProps } from "../core/types";
import { readableOn, toNumber } from "../core/utils";
import { stampCardsStyles } from "./StampCardsStyles";

export interface StampCard {
  title: string;
  /** A short text, shown when the stamp opens. About 50 characters fit. */
  text?: string;
  /** A built-in icon name, or an element of your own that is sized in `em`. @default "star" */
  icon?: IconName | ReactElement;
  /** Colour of the stamp. The words on it turn light or dark to suit it. */
  color?: string;
  /** Printed in the corner of the picture, like the price of a stamp. */
  value?: string;
  /** Renders the stamp as a link. */
  href?: string;
}

export interface StampCardsProps extends Omit<BaseProps, "onSelect">, SpeedProps {
  /** The stamps. Two to four look best. */
  items?: readonly StampCard[];
  /** `"stamp"` bites round holes out of the edge, `"wave"` adds round scallops. @default "stamp" */
  edge?: "stamp" | "wave";
  /** Colour of the paper behind the stamps. @default "#fbeed6" */
  background?: string;
  /** Striped airmail rim around the box. @default true */
  stripes?: boolean;
  /** Open the stamps in turn until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when an open stamp is clicked. On touch screens the first tap opens it. */
  onSelect?: (item: StampCard, index: number) => void;
}

const DEFAULT_ITEMS: readonly StampCard[] = [
  {
    title: "Sunrise",
    text: "Golden hour, sent from the hilltop.",
    icon: "sun",
    color: "#dd3b4b",
    value: "25",
  },
  {
    title: "Forest",
    text: "Pine air and a path that nobody swept.",
    icon: "leaf",
    color: "#17854e",
    value: "40",
  },
  {
    title: "Tides",
    text: "Salt, wind, and the last boat home.",
    icon: "drop",
    color: "#2767de",
    value: "60",
  },
];

const COLORS = ["#dd3b4b", "#17854e", "#2767de", "#7a45d8", "#c2570c"];
const LEANS = [-3.2, 2.2, -1.6, 2.8];

/** Holes around one stamp. Their spacing follows the outline, so the last always meets the first. */
const TEETH = 54;
const DEMO_MS = 2400;

const SCENES: readonly ReactNode[] = [
  // Hills
  <g key="hills">
    <path
      className="mxac-stamp-cards-far"
      d="M-70 118C-30 92-6 90 26 108s62 12 104-10 52-16 80-10v82H-70Z"
    />
    <path
      className="mxac-stamp-cards-near"
      d="M-70 140c40-22 78-24 116-6s60 8 84-8 52-14 80-8v68H-70Z"
    />
  </g>,
  // Trees
  <g key="trees">
    <path
      className="mxac-stamp-cards-far"
      d="M-70 170v-44l12-26 12 26 12-38 14 38 11-24 11 24 13-40 14 40 12-26 12 26 13-36 14 36 12-24 12 24 12-34 14 34 12-22 10 22v46Z"
    />
    <path
      className="mxac-stamp-cards-near"
      d="M-70 170v-24l14-20 14 20 13-28 15 28 14-20 14 20 13-30 15 30 14-22 14 22 13-26 15 26 14-20 14 20 12-24 14 24v26Z"
    />
  </g>,
  // Waves
  <g key="waves">
    <path
      className="mxac-stamp-cards-far"
      d="M-70 112q11-11 22 0t22 0 22 0 22 0 22 0 22 0 22 0 22 0 22 0 22 0v70H-70Z"
    />
    <path
      className="mxac-stamp-cards-near"
      d="M-81 132q11-11 22 0t22 0 22 0 22 0 22 0 22 0 22 0 22 0 22 0 22 0v50H-81Z"
    />
  </g>,
];

/** Bright postage stamps whose perforated edge crawls round endlessly; each opens from picture to words. */
export function StampCards({
  items = DEFAULT_ITEMS,
  edge = "stamp",
  background = "#fbeed6",
  stripes = true,
  autoPlay = true,
  onSelect,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: StampCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId().replace(/[^\w-]/g, "");
  const listRef = useRef<HTMLUListElement>(null);
  const demoBeat = useRef(0);
  const openAtPress = useRef(true);
  const [open, setOpen] = useState(-1);
  const [used, setUsed] = useState(false);
  const count = items.length;
  const pace = toNumber(speed, 1, 0, 10);

  // A new playback rate carries on from the current position; a new duration would jump.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `count` brings new edges, `edge` does not
  useEffect(() => {
    listRef.current?.querySelectorAll(".mxac-stamp-cards-holes").forEach((holes, index) => {
      for (const animation of holes.getAnimations()) {
        animation.updatePlaybackRate(pace * (index === open ? 3 : 1));
      }
    });
  }, [pace, open, count]);

  useDemoTimer(
    listRef,
    () => {
      // Every stamp in turn, then one beat with all of them closed.
      const beat = demoBeat.current % (count + 1);
      demoBeat.current += 1;
      setOpen(beat === count ? -1 : beat);
    },
    { playing: autoPlay && !used && !stopped && count > 0, everyMs: DEMO_MS, firstMs: 300 },
  );

  const show = (index: number) => {
    setUsed(true);
    setOpen(index);
  };
  const hide = (index: number) => setOpen((current) => (current === index ? -1 : current));

  const handleClick = (event: MouseEvent, item: StampCard, index: number) => {
    const revealOnly = !openAtPress.current;
    openAtPress.current = true;
    show(index);
    if (revealOnly) event.preventDefault();
    else onSelect?.(item, index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Stamp cards"
      defaultRole="group"
      styles={stampCardsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-stamp-cards-bg": background,
        "--mxac-stamp-cards-n": Math.max(1, count),
      }}
    >
      <div className="mxac-stamp-cards">
        {stripes ? <div className="mxac-stamp-cards-stripes" /> : null}
        <ul ref={listRef} className="mxac-stamp-cards-list">
          {items.map((item, index) => {
            const mask = `mxac-stamp-cards-${id}-${index}`;
            const icon = item.icon ?? "star";
            const color = item.color ?? (COLORS[index % COLORS.length] as string);
            const shared = {
              className: "mxac-stamp-cards-button",
              "aria-label": item.text ? `${item.title}: ${item.text}` : item.title,
              onPointerDown: (event: PointerEvent) => {
                // A stamp the demo happened to open is not the visitor's yet.
                openAtPress.current =
                  event.pointerType !== "touch" || (open === index && (used || stopped));
              },
              onPointerCancel: () => {
                openAtPress.current = true;
              },
              onClick: (event: MouseEvent) => handleClick(event, item, index),
              children: (
                <span className="mxac-stamp-cards-stamp" aria-hidden="true">
                  <svg
                    className="mxac-stamp-cards-paper"
                    data-edge={edge}
                    focusable="false"
                    aria-hidden="true"
                  >
                    <mask
                      id={mask}
                      maskUnits="userSpaceOnUse"
                      x="0"
                      y="0"
                      width="100%"
                      height="100%"
                    >
                      <rect className="mxac-stamp-cards-sheet-rect" fill="#fff" />
                      <rect className="mxac-stamp-cards-holes" pathLength={TEETH} />
                    </mask>
                    <g className="mxac-stamp-cards-shade">
                      <rect width="100%" height="100%" mask={`url(#${mask})`} />
                    </g>
                    <rect
                      className="mxac-stamp-cards-ground"
                      width="100%"
                      height="100%"
                      mask={`url(#${mask})`}
                    />
                  </svg>
                  <span className="mxac-stamp-cards-picture">
                    <span className="mxac-stamp-cards-art">
                      <svg
                        className="mxac-stamp-cards-scene"
                        viewBox="0 0 100 156"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <circle className="mxac-stamp-cards-disc" cx="50" cy="61" r="37" />
                        <circle className="mxac-stamp-cards-ring" cx="50" cy="61" r="45" />
                        <circle className="mxac-stamp-cards-ring" cx="50" cy="61" r="54" />
                        {SCENES[index % SCENES.length]}
                      </svg>
                      <span className="mxac-stamp-cards-icon">
                        {typeof icon === "string" ? <Icon name={icon} strokeWidth={1.6} /> : icon}
                      </span>
                    </span>
                    {item.value ? (
                      <span className="mxac-stamp-cards-value">{item.value}</span>
                    ) : null}
                    <svg
                      className="mxac-stamp-cards-postmark"
                      viewBox="0 0 84 56"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <circle cx="28" cy="28" r="21" />
                      <circle cx="28" cy="28" r="14" strokeDasharray="2.5 2.5" />
                      <path d="m28 20 2.4 5 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8Z" />
                      <path d="M50 16q4.500-4 9 0t9 0 9 0M51 24q4.500-4 9 0t9 0 9 0M51 32q4.500-4 9 0t9 0 9 0M50 40q4.500-4 9 0t9 0 9 0" />
                    </svg>
                  </span>
                  <span className="mxac-stamp-cards-window">
                    <span className="mxac-stamp-cards-copy">
                      <span className="mxac-stamp-cards-title">{item.title}</span>
                      {item.text ? (
                        <span className="mxac-stamp-cards-text">{item.text}</span>
                      ) : null}
                      <span className="mxac-stamp-cards-more">
                        <Icon name="arrowRight" strokeWidth={2.4} />
                      </span>
                    </span>
                  </span>
                </span>
              ),
            };
            return (
              <li
                key={index}
                className="mxac-stamp-cards-slot"
                data-open={index === open}
                style={
                  {
                    "--mxac-stamp-cards-color": color,
                    "--mxac-stamp-cards-on": readableOn(color),
                    "--mxac-stamp-cards-lean": `${LEANS[index % LEANS.length]}deg`,
                  } as CSSProperties
                }
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") show(index);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === "touch") return;
                  if (!event.currentTarget.querySelector(":focus-visible")) hide(index);
                }}
                onFocus={(event) => {
                  if (event.target.matches(":focus-visible")) show(index);
                }}
                onBlur={() => hide(index)}
              >
                {item.href ? (
                  <a {...shared} href={item.href} draggable={false} />
                ) : (
                  <button type="button" {...shared} />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </EffectRoot>
  );
}
