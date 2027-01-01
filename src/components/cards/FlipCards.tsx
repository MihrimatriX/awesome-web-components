"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp } from "../core/utils";
import { styles } from "./FlipCardsStyles";

export interface FlipCard {
  title: string;
  /** Short text on the back. About 45 characters fit at every size. */
  text?: string;
  /** A built-in icon name, or an element of your own that is sized in `em`. */
  icon?: IconName | ReactElement;
  /** Card colour; the text on it is white. Cards without one take turns through red, blue and green. */
  color?: string;
  /** Button label on the back. @default "Learn more" */
  action?: string;
  /** Turns the button into a link. */
  href?: string;
}

export interface FlipCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The cards, left to right (stacked in tall boxes). Two to five look best; more scroll. */
  cards?: readonly FlipCard[];
  /** Colour of the surface behind the cards. @default "#ece8df" */
  backdrop?: string;
  /** Turn the cards over one by one until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when the button on the back of a card is pressed. */
  onSelect?: (card: FlipCard, index: number) => void;
}

const DEFAULT_CARDS: readonly FlipCard[] = [
  { icon: "rocket", title: "Launch", text: "From first sketch to live site in two weeks." },
  { icon: "palette", title: "Design", text: "One calm system for every screen you own." },
  { icon: "chart", title: "Grow", text: "Clear numbers, and someone to explain them." },
];

const COLORS = ["#d92d3c", "#2460e0", "#0c7f43"];

/** Titles over 12 characters shrink a little before they are cut off. */
const titleFit = (title: string) => clamp(12 / Math.max(1, title.length), 0.72, 1);

const TURN_MS = 2600;

/** Bright cards with a big icon that turn over in 3D to show a title, a text and a button. */
export function FlipCards({
  cards = DEFAULT_CARDS,
  backdrop = "#ece8df",
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: FlipCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const pressedWith = useRef("");
  // `way` is the side the card turns to: away from the edge the pointer came in from.
  const [turned, setTurned] = useState({ index: -1, way: 1 });
  const [touched, setTouched] = useState(false);
  const count = cards.length;

  const touring = autoPlay && !touched && !stopped && count > 0;
  useEffect(() => {
    if (!touring) return undefined;
    const next = () => {
      if (!listRef.current?.closest("[data-mxac-offscreen]")) {
        setTurned((current) => ({ index: (current.index + 1) % count, way: 1 }));
      }
    };
    const first = setTimeout(next, 900);
    const turns = setInterval(next, TURN_MS);
    return () => {
      clearTimeout(first);
      clearInterval(turns);
    };
  }, [touring, count]);

  const turn = (index: number, way = 1) => {
    setTouched(true);
    setTurned((current) => (current.index === index ? current : { index, way }));
  };
  const turnBack = (index: number) => {
    setTurned((current) => (current.index === index ? { index: -1, way: 1 } : current));
  };

  const handleEnter = (event: PointerEvent<HTMLLIElement>, index: number) => {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    turn(index, event.clientX < rect.left + rect.width / 2 ? 1 : -1);
  };

  const handleLeave = (event: PointerEvent<HTMLLIElement>, index: number) => {
    // Someone working on the back with the keyboard keeps it, wherever the mouse drifts.
    if (event.pointerType === "touch" || event.currentTarget.querySelector(":focus-visible"))
      return;
    turnBack(index);
  };

  const handleToggle = (event: MouseEvent, index: number) => {
    // A mouse has already turned the card by hovering, so its click must not undo that.
    const byMouse = event.detail > 0 && pressedWith.current === "mouse";
    if (turned.index === index && !byMouse) {
      setTouched(true);
      turnBack(index);
    } else turn(index);
  };

  const handleKey = (event: KeyboardEvent<HTMLLIElement>, index: number) => {
    if (event.key !== "Escape" || turned.index !== index) return;
    event.currentTarget.querySelector<HTMLElement>("button")?.focus();
    turnBack(index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Flip cards"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-flip-cards-backdrop": backdrop,
        "--mxac-flip-cards-n": Math.max(1, count),
        // A row that scrolls anyway keeps its cards at a comfortable size.
        "--mxac-flip-cards-floor": count > 5 ? "14px" : "8.2px",
      }}
    >
      <div className="mxac-flip-cards" data-many={count > 1 || undefined}>
        <ul className="mxac-flip-cards-list" ref={listRef}>
          {cards.map((card, index) => {
            const open = turned.index === index;
            const icon = card.icon ?? "star";
            const action = {
              className: "mxac-flip-cards-action",
              onClick: () => onSelect?.(card, index),
              "aria-label": `${card.action ?? "Learn more"}: ${card.title}`,
              children: (
                <>
                  <span>{card.action ?? "Learn more"}</span>
                  <Icon name="arrowRight" strokeWidth={2.4} />
                </>
              ),
            };
            return (
              <li
                className="mxac-flip-cards-item"
                key={`${index}-${card.title}`}
                data-open={open}
                style={
                  {
                    "--mxac-flip-cards-color": card.color ?? COLORS[index % COLORS.length],
                    "--mxac-flip-cards-fit": titleFit(card.title),
                    "--mxac-flip-cards-way": open ? turned.way : undefined,
                  } as CSSProperties
                }
                onPointerEnter={(event) => handleEnter(event, index)}
                onPointerLeave={(event) => handleLeave(event, index)}
                onFocus={() => setTouched(true)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) turnBack(index);
                }}
                onKeyDown={(event) => handleKey(event, index)}
              >
                <button
                  type="button"
                  className="mxac-flip-cards-toggle"
                  aria-label={card.title}
                  aria-expanded={open}
                  aria-controls={`${id}-${index}`}
                  onPointerDown={(event) => {
                    pressedWith.current = event.pointerType;
                  }}
                  onClick={(event) => handleToggle(event, index)}
                />
                <div className="mxac-flip-cards-scene">
                  <div className="mxac-flip-cards-face" aria-hidden="true">
                    <div className="mxac-flip-cards-panel" />
                    <div className="mxac-flip-cards-icon">
                      {typeof icon === "string" ? <Icon name={icon} strokeWidth={1.5} /> : icon}
                    </div>
                    <div className="mxac-flip-cards-front-copy">
                      <span className="mxac-flip-cards-name">{card.title}</span>
                      <span className="mxac-flip-cards-hint" />
                    </div>
                  </div>
                  <div className="mxac-flip-cards-face mxac-flip-cards-back" id={`${id}-${index}`}>
                    <div className="mxac-flip-cards-panel" />
                    <div className="mxac-flip-cards-copy">
                      <h3 className="mxac-flip-cards-title">{card.title}</h3>
                      {card.text ? <p className="mxac-flip-cards-text">{card.text}</p> : null}
                    </div>
                    {card.href ? (
                      <a {...action} href={card.href} />
                    ) : (
                      <button type="button" {...action} />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </EffectRoot>
  );
}
