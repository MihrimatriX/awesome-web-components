"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import { observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { cx } from "../core/utils";
import { styles } from "./ServiceCardsStyles";

export interface ServiceCardItem {
  title: string;
  text?: string;
  icon?: IconName;
  /** Button label. An empty string leaves the button out. @default "Read more" */
  action?: string;
  /** Turns the button into a link. */
  href?: string;
}

export interface ServiceCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The cards, left to right (top to bottom in a tall box). @default Design, Development, Launch */
  items?: readonly ServiceCardItem[];
  /** Colour of the first corner line. @default "#ff4d6d" */
  accent?: string;
  /** Colour of the second corner line. @default "#2ee6c5" */
  accentAlt?: string;
  /** Open the cards one after another while nobody is using them. @default true */
  autoPlay?: boolean;
  /** The open card, `null` for none. Makes the component controlled and turns `autoPlay` off. */
  openIndex?: number | null;
  /** The card that starts open. @default 1 with `autoPlay`, otherwise none */
  defaultOpenIndex?: number | null;
  /** Called when a card opens, and with `null` when they all close. */
  onOpenIndexChange?: (index: number | null) => void;
  /** Called when a card's button is pressed. */
  onSelect?: (item: ServiceCardItem, index: number) => void;
}

const DEFAULT_ITEMS: readonly ServiceCardItem[] = [
  {
    title: "Design",
    text: "Clear interfaces and a visual language that your whole team can build on for years.",
    icon: "palette",
  },
  {
    title: "Development",
    text: "Fast, accessible front ends with clean code that stays easy to read and change.",
    icon: "code",
  },
  {
    title: "Launch",
    text: "Releases without surprises, then measured and improved from the first day on.",
    icon: "rocket",
  },
];

const AUTO_STEP_MS = 2600;

/** Dark service cards whose corner lines run to the opposite corners while the card opens. */
export function ServiceCards({
  items = DEFAULT_ITEMS,
  accent = "#ff4d6d",
  accentAlt = "#2ee6c5",
  autoPlay = true,
  openIndex,
  defaultOpenIndex,
  onOpenIndexChange,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: ServiceCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const stageRef = useRef<HTMLDivElement>(null);
  /** When a tap last opened a card: the click that follows must not press the button it revealed. */
  const tapOpenedAt = useRef(-Infinity);
  const isOpeningTap = (event: MouseEvent) => event.timeStamp - tapOpenedAt.current < 500;

  const controlled = openIndex !== undefined;
  const cycling = autoPlay && !controlled;
  const [ownOpen, setOwnOpen] = useState<number | null>(
    defaultOpenIndex !== undefined
      ? defaultOpenIndex
      : cycling
        ? Math.min(1, items.length - 1)
        : null,
  );
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const open = controlled ? openIndex : ownOpen;

  const show = (index: number | null) => {
    if (index === open) return;
    if (!controlled) setOwnOpen(index);
    onOpenIndexChange?.(index);
  };
  const advance = useLatest(() => show(open === null ? 0 : (open + 1) % items.length));

  const running = cycling && !stopped && !hovering && !focused && items.length > 1;
  useEffect(() => {
    const stage = stageRef.current;
    if (!running || !stage) return undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const stopVisibility = observeVisibility(stage, (visible) => {
      clearInterval(timer);
      if (visible) timer = setInterval(() => advance.current(), AUTO_STEP_MS);
    });
    return () => {
      clearInterval(timer);
      stopVisibility();
    };
  }, [running, advance]);

  const handleFocus = (event: FocusEvent, index: number) => {
    // A mouse or finger press focuses the button too, but the pointer already opened the card.
    if (!event.target.matches(":focus-visible")) return;
    setFocused(true);
    show(index);
  };
  const handleBlur = (event: FocusEvent) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setFocused(false);
    if (focused && !cycling && !hovering) show(null);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Services"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-service-cards-a": accent,
        "--mxac-service-cards-b": accentAlt,
        "--mxac-service-cards-count": items.length,
      }}
    >
      <div className="mxac-service-cards" ref={stageRef}>
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          focusable="false"
          style={{ position: "absolute" }}
        >
          <defs>
            <linearGradient id={`${id}-panel`} x1="0" y1="0" x2=".35" y2="1">
              <stop offset="0" stopColor="#25272f" />
              <stop offset="1" stopColor="#191a20" />
            </linearGradient>
            <radialGradient id={`${id}-tint`} cx=".5" cy="0" r=".95">
              <stop offset="0" style={{ stopColor: accentAlt, stopOpacity: 0.17 }} />
              <stop offset="1" style={{ stopColor: accentAlt, stopOpacity: 0 }} />
            </radialGradient>
          </defs>
        </svg>
        <ul
          className="mxac-service-cards-list"
          onPointerLeave={(event) => {
            // A lifted finger "leaves" as well: what it opened stays open.
            if (event.pointerType === "touch") return;
            setHovering(false);
            if (!cycling && !focused) show(null);
          }}
          onBlur={handleBlur}
        >
          {items.map((item, index) => {
            const { title, text, icon = "star", action = "Read more", href } = item;
            const button = {
              className: "mxac-service-cards-button",
              "aria-label": action ? `${action}: ${title}` : undefined,
            };
            const buttonContent = (
              <>
                <span className="mxac-service-cards-action">{action}</span>
                <Icon name="arrowRight" strokeWidth={2.2} />
              </>
            );
            return (
              <li
                className="mxac-service-cards-card"
                key={index}
                data-open={open === index}
                style={{ "--mxac-service-cards-delay": `${index * -1.1}s` } as CSSProperties}
                onPointerEnter={(event) => {
                  if (event.pointerType === "touch") return;
                  setHovering(true);
                  show(index);
                }}
                onPointerUp={(event) => {
                  if (event.pointerType !== "touch") return;
                  if (open !== index) tapOpenedAt.current = event.timeStamp;
                  setHovering(true);
                  show(index);
                }}
                onFocus={(event) => handleFocus(event, index)}
              >
                <svg className="mxac-service-cards-frame" aria-hidden="true" focusable="false">
                  <rect
                    className="mxac-service-cards-panel"
                    style={{ fill: `url(#${id}-panel)` }}
                  />
                  <rect className="mxac-service-cards-tint" style={{ fill: `url(#${id}-tint)` }} />
                  {["a", "b"].flatMap((tone) =>
                    ["mxac-service-cards-halo", ""].map((halo) => (
                      <rect
                        className={cx(
                          "mxac-service-cards-line",
                          halo,
                          `mxac-service-cards-${tone}`,
                        )}
                        pathLength={100}
                        key={tone + halo}
                      />
                    )),
                  )}
                </svg>
                <div className="mxac-service-cards-window">
                  <div className="mxac-service-cards-content">
                    <div className="mxac-service-cards-head">
                      <span className="mxac-service-cards-tile" aria-hidden="true">
                        <svg
                          className="mxac-service-cards-orbit"
                          viewBox="0 0 100 100"
                          aria-hidden="true"
                          focusable="false"
                        >
                          {["a", "b"].map((tone) => (
                            <rect
                              className={`mxac-service-cards-${tone}`}
                              x="1.5"
                              y="1.5"
                              width="97"
                              height="97"
                              rx="18"
                              pathLength={100}
                              key={tone}
                            />
                          ))}
                        </svg>
                        <span className="mxac-service-cards-icon">
                          <Icon name={icon} strokeWidth={1.5} />
                        </span>
                      </span>
                      <h3 className="mxac-service-cards-title">{title}</h3>
                    </div>
                    <div className="mxac-service-cards-body">
                      {text ? (
                        <p
                          className="mxac-service-cards-text mxac-service-cards-reveal"
                          style={{ "--mxac-service-cards-step": 0 } as CSSProperties}
                        >
                          {text}
                        </p>
                      ) : null}
                      {action ? (
                        <span
                          className="mxac-service-cards-reveal"
                          style={{ "--mxac-service-cards-step": 1 } as CSSProperties}
                        >
                          {href ? (
                            <a
                              {...button}
                              href={href}
                              onClick={(event) => {
                                if (isOpeningTap(event)) event.preventDefault();
                                else onSelect?.(item, index);
                              }}
                            >
                              {buttonContent}
                            </a>
                          ) : (
                            <button
                              {...button}
                              type="button"
                              onClick={(event) => {
                                if (!isOpeningTap(event)) onSelect?.(item, index);
                              }}
                            >
                              {buttonContent}
                            </button>
                          )}
                        </span>
                      ) : null}
                    </div>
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
