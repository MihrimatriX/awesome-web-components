"use client";

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";
import { sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { styles } from "./PolaroidCardsStyles";

export interface PolaroidCard {
  /** Picture URL. It is cropped to a square. */
  image: string;
  /** Describes the picture to screen readers. Leave empty when the title says it all. */
  alt?: string;
  /** Written on the white strip under the picture. */
  title: string;
  /** Short text shown when the picture slides up. About 40 characters fit at every size. */
  text?: string;
  /** Button label. @default "Read more" */
  action?: string;
  /** Turns the button into a link. */
  href?: string;
}

export interface PolaroidCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The photos, left to right. Three to five look best; more of them scroll. */
  cards?: readonly PolaroidCard[];
  /** Button colour. Its label is white, so pick a dark one. @default "#14713d" */
  accent?: string;
  /** Colour of the backdrop; its light and dark tones are mixed from it. @default "#7fd069" */
  backdrop?: string;
  /** How crooked the resting photos lie, in degrees (0–12). @default 6 */
  tilt?: number;
  /** Open the cards in turn until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when a card's button is pressed. */
  onSelect?: (card: PolaroidCard, index: number) => void;
}

const DEFAULT_CARDS: readonly PolaroidCard[] = [
  {
    image: sceneImage("fjord", 480, 480),
    alt: "Blue mountains above a calm fjord",
    title: "Cold morning",
    text: "First ferry out, and the water still like glass.",
  },
  {
    image: sceneImage("canyon", 480, 480),
    alt: "Red canyon walls at sunset",
    title: "Last light",
    text: "We missed the bus. Best mistake yet.",
  },
  {
    image: sceneImage("meadow", 480, 480),
    alt: "Green hills under a bright spring sky",
    title: "Picnic hill",
    text: "Bread, cheese and a grassy blanket.",
  },
];

/** Share of the full tilt each photo gets, so neighbours never lean the same way. */
const TILTS = [-1, 0.55, -0.45, 0.9, -0.7, 0.4];

/** Titles over 13 characters shrink a little before they are cut off. */
const titleFit = (title: string) => clamp(13 / Math.max(1, title.length), 0.72, 1);

const TURN_MS = 2800;

const LEAFLETS = Array.from({ length: 11 }, (_, index) => {
  const t = index / 10;
  return { x: 18 + t * 168, y: 100 - Math.sin(t * 1.9) * 26, size: 1 - t * 0.62, turn: t * 20 };
});

function Frond({ className }: { className: string }) {
  return (
    <div className={className} aria-hidden="true">
      <svg viewBox="0 0 210 180" aria-hidden="true" focusable="false">
        <path
          d="M0 104C60 84 120 66 200 80"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {LEAFLETS.map(({ x, y, size, turn }) => (
          <g
            key={x}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(2)})`}
          >
            <path
              transform={`rotate(${(-52 + turn).toFixed(1)})`}
              d="M0 0C14-15 48-17 82 0 48 11 14 11 0 0Z"
            />
            <path
              transform={`rotate(${(64 - turn).toFixed(1)})`}
              d="M0 0C14-11 48-11 82 0 48 17 14 15 0 0Z"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Crooked instant photos taped to a fresh green wall; the picture slides up to tell its story. */
export function PolaroidCards({
  cards = DEFAULT_CARDS,
  accent = "#14713d",
  backdrop = "#7fd069",
  tilt = 6,
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: PolaroidCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(-1);
  const [touched, setTouched] = useState(false);
  const count = cards.length;
  const tiltValue = toNumber(tilt, 6, 0, 12);

  const touring = autoPlay && !touched && !stopped && count > 0;
  useEffect(() => {
    if (!touring) return undefined;
    const next = () => {
      if (!listRef.current?.closest("[data-mxac-offscreen]")) {
        setOpen((current) => (current + 1) % count);
      }
    };
    const first = setTimeout(next, 700);
    const turns = setInterval(next, TURN_MS);
    return () => {
      clearTimeout(first);
      clearInterval(turns);
    };
  }, [touring, count]);

  const take = (index: number) => {
    setTouched(true);
    setOpen(index);
  };

  // A tap opens the next card before the last one loses focus, so only its own card may close.
  const release = (index: number) => setOpen((current) => (current === index ? -1 : current));

  const handleTap = (event: PointerEvent, index: number) => {
    if (event.pointerType !== "touch") return;
    if ((event.target as Element).closest("a, button")) return;
    take(open === index ? -1 : index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Instant photo cards"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-polaroid-cards-accent": accent,
        "--mxac-polaroid-cards-backdrop": backdrop,
        "--mxac-polaroid-cards-n": Math.max(1, count),
        "--mxac-polaroid-cards-lines": count > 5 ? 2 : 3,
        // A row that scrolls anyway keeps its cards at a comfortable size.
        "--mxac-polaroid-cards-floor": count > 5 ? "14px" : "8.5px",
      }}
    >
      <div className="mxac-polaroid-cards">
        <Frond className="mxac-polaroid-cards-frond mxac-polaroid-cards-frond-a" />
        <Frond className="mxac-polaroid-cards-frond mxac-polaroid-cards-frond-b" />
        <ul className="mxac-polaroid-cards-list" ref={listRef}>
          {cards.map((card, index) => {
            const action = {
              className: "mxac-polaroid-cards-action",
              "aria-label": `${card.action ?? "Read more"}: ${card.title}`,
              onClick: () => onSelect?.(card, index),
              children: <span>{card.action ?? "Read more"}</span>,
            };
            return (
              <li
                className="mxac-polaroid-cards-item"
                key={`${index}-${card.title}`}
                data-open={open === index}
                style={
                  {
                    "--mxac-polaroid-cards-i": index,
                    "--mxac-polaroid-cards-fit": titleFit(card.title),
                    "--mxac-polaroid-cards-tilt": `${(TILTS[index % TILTS.length]! * tiltValue).toFixed(2)}deg`,
                  } as CSSProperties
                }
                onPointerEnter={(event) => event.pointerType !== "touch" && take(index)}
                onPointerLeave={(event) => event.pointerType !== "touch" && release(index)}
                onPointerUp={(event) => handleTap(event, index)}
                onFocus={() => take(index)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) release(index);
                }}
              >
                <div className="mxac-polaroid-cards-print">
                  <div className="mxac-polaroid-cards-slot">
                    <div className="mxac-polaroid-cards-body">
                      <h3 className="mxac-polaroid-cards-title">{card.title}</h3>
                      {card.text ? <p className="mxac-polaroid-cards-text">{card.text}</p> : null}
                      {card.href ? (
                        <a {...action} href={card.href} />
                      ) : (
                        <button type="button" {...action} />
                      )}
                    </div>
                  </div>
                  <div className="mxac-polaroid-cards-photo">
                    <div className="mxac-polaroid-cards-window">
                      <img src={card.image || undefined} alt={card.alt ?? ""} draggable={false} />
                    </div>
                  </div>
                  <span className="mxac-polaroid-cards-tape" aria-hidden="true" />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </EffectRoot>
  );
}
