"use client";

import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import {
  BalloonSubject,
  ForestScene,
  FoxSubject,
  RocketSubject,
  SkyScene,
  SpaceScene,
} from "./PopOutCardsArt";
import { popOutCardsStyles } from "./PopOutCardsStyles";

export interface PopOutCard {
  title: string;
  /** A short line that appears when the card is up. Left out when the box is small. */
  text?: string;
  /** The figure that rises: an `<svg>` or a cut-out `<img alt="">`, about 5:6 (width to height). */
  subject: ReactNode;
  /** Any CSS background for the frame. */
  background?: string;
  /** Drawing or picture inside the frame, behind the figure. */
  scene?: ReactNode;
  /** Dark colour under the title. Keep it dark enough for white text. */
  color?: string;
  /** Renders the card as a link. */
  href?: string;
}

export interface PopOutCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The cards; two to four look best. */
  cards?: readonly PopOutCard[];
  /** How far a raised card leans back, in degrees (0–50). @default 32 */
  lean?: number;
  /** Colour behind the cards. @default "#f3e9dc" */
  background?: string;
  /** Raise one card after the other until someone uses them. @default true */
  autoPlay?: boolean;
  /** A card was chosen. On touch screens the first tap only raises the card. */
  onSelect?: (card: PopOutCard, index: number) => void;
}

const DEFAULT_CARDS: readonly PopOutCard[] = [
  {
    title: "Lift Off",
    text: "Next stop, the ringed moon",
    subject: <RocketSubject />,
    scene: <SpaceScene />,
    background: "linear-gradient(180deg, #2a1a6b, #5b35b8 60%, #a06be6)",
    color: "#24104f",
  },
  {
    title: "Wild Trail",
    text: "Follow the red tail home",
    subject: <FoxSubject />,
    scene: <ForestScene />,
    background: "linear-gradient(180deg, #58c6b8, #b6e6b4 60%, #ffe9a8)",
    color: "#0b3d3a",
  },
  {
    title: "Sky High",
    text: "Drift above the blue peaks",
    subject: <BalloonSubject />,
    scene: <SkyScene />,
    background: "linear-gradient(180deg, #3f9df0, #a8dcfb 55%, #ffe0cf)",
    color: "#232a72",
  },
];

const DEMO_MS = 2200;

/** Cards that lean back while their figure springs up out of the frame. */
export function PopOutCards({
  cards = DEFAULT_CARDS,
  lean = 32,
  background = "#f3e9dc",
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: PopOutCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLUListElement>(null);
  const raisedAtPress = useRef(true);
  const [raised, setRaised] = useState<number | null>(null);
  const [demoStep, setDemoStep] = useState(0);
  const [touched, setTouched] = useState(false);

  const count = Math.max(1, cards.length);
  const demo = autoPlay && !touched;
  // The demo starts with the middle card, which is also the still picture when motion is off.
  const active = demo ? (Math.floor((count - 1) / 2) + demoStep) % count : raised;

  const raise = (index: number | null) => {
    setTouched(true);
    setRaised(index);
  };

  useEffect(() => {
    const list = listRef.current;
    if (!demo || stopped || !list) return undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = observeVisibility(list, (visible) => {
      clearInterval(timer);
      if (visible) timer = setInterval(() => setDemoStep((step) => step + 1), DEMO_MS);
    });
    return () => {
      clearInterval(timer);
      stop();
    };
  }, [demo, stopped]);

  // Touch has no "leave": a tap anywhere else lowers the card.
  useEffect(() => {
    if (raised === null) return undefined;
    const lower = (event: globalThis.PointerEvent) => {
      if (!listRef.current?.contains(event.target as Node)) setRaised(null);
    };
    document.addEventListener("pointerdown", lower);
    return () => document.removeEventListener("pointerdown", lower);
  }, [raised]);

  const cardProps = (card: PopOutCard, index: number) => ({
    className: "mxac-pop-out-cards-card",
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType !== "touch") raise(index);
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const focused = listRef.current?.querySelector(":focus-visible")?.closest("li");
      const at = focused ? Array.prototype.indexOf.call(listRef.current?.children, focused) : -1;
      raise(at < 0 ? null : at);
    },
    onPointerDown: (event: PointerEvent) => {
      // The demo may raise a card a moment before the finger lands: that does not count.
      raisedAtPress.current =
        event.pointerType !== "touch" || (active === index && (!demo || stopped));
    },
    onPointerCancel: () => {
      raisedAtPress.current = true;
    },
    onFocus: (event: { currentTarget: Element }) => {
      if (event.currentTarget.matches(":focus-visible")) raise(index);
    },
    onBlur: (event: { currentTarget: Element }) => {
      if (!event.currentTarget.matches(":hover")) {
        setRaised((current) => (current === index ? null : current));
      }
    },
    onClick: (event: MouseEvent) => {
      const raiseOnly = !raisedAtPress.current;
      raisedAtPress.current = true;
      raise(index);
      if (raiseOnly) event.preventDefault();
      else onSelect?.(card, index);
    },
  });

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Picture cards"
      defaultRole="group"
      styles={popOutCardsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-pop-out-cards-bg": background,
        "--mxac-pop-out-cards-lean": `${toNumber(lean, 32, 0, 50)}deg`,
        "--mxac-pop-out-cards-n": count,
      }}
    >
      <div className="mxac-pop-out-cards">
        <ul ref={listRef} className="mxac-pop-out-cards-list">
          {cards.map((card, index) => {
            const content = (
              <>
                <span className="mxac-pop-out-cards-ground" />
                <span className="mxac-pop-out-cards-frame" aria-hidden="true">
                  {card.scene ? (
                    <span className="mxac-pop-out-cards-scene">{card.scene}</span>
                  ) : null}
                </span>
                <span className="mxac-pop-out-cards-veil" />
                <span className="mxac-pop-out-cards-subject" aria-hidden="true">
                  {card.subject}
                </span>
                <span className="mxac-pop-out-cards-copy">
                  <span className="mxac-pop-out-cards-title">{card.title}</span>
                  {card.text ? <span className="mxac-pop-out-cards-text">{card.text}</span> : null}
                </span>
              </>
            );
            return (
              <li
                key={index}
                className="mxac-pop-out-cards-slot"
                data-active={active === index}
                data-plain={!card.text}
                style={
                  {
                    "--mxac-pop-out-cards-fill":
                      card.background ?? "linear-gradient(180deg, #7c6cf0, #e69ad0)",
                    "--mxac-pop-out-cards-deep": card.color ?? "#2a1650",
                  } as CSSProperties
                }
              >
                {card.href ? (
                  <a {...cardProps(card, index)} href={card.href} draggable={false}>
                    {content}
                  </a>
                ) : (
                  <button {...cardProps(card, index)} type="button">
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
