"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import { observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import { glassFanCardsStyles } from "./GlassFanCardsStyles";

export interface GlassFanItem {
  title: string;
  /** A short line under the title, left out when the box is small. */
  text?: string;
  /** A built-in icon name or your own node (sized in `em`). @default "star" */
  icon?: IconName | ReactNode;
  /** Light inside the glass. Any CSS colour. */
  color?: string;
  /** Renders the card as a link. */
  href?: string;
}

export interface GlassFanCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The cards; three to five look best. */
  items?: readonly GlassFanItem[];
  /** Degrees between two cards of the closed fan (0–30). @default 15 */
  angle?: number;
  /** Frosting of the glass in pixels (0–40). @default 14 */
  blur?: number;
  /** Colour behind the cards. @default "#0b1c2e" */
  background?: string;
  /** Controls the fan: `true` is the straight row, `false` the stack. */
  open?: boolean;
  /** Start as a row. Ignored when `open` is set. @default false */
  defaultOpen?: boolean;
  /** Called when a pointer, tap or focus opens or closes the fan. */
  onOpenChange?: (open: boolean) => void;
  /** Open and close by itself until someone touches it. @default true */
  autoPlay?: boolean;
  /** A card was chosen. On touch screens the first tap only opens the fan. */
  onSelect?: (item: GlassFanItem, index: number) => void;
}

const DEFAULT_ITEMS: readonly GlassFanItem[] = [
  {
    title: "Design",
    text: "Shape rough ideas into clear screens.",
    icon: "palette",
    color: "#38bdf8",
  },
  { title: "Develop", text: "Turn the screens into working code.", icon: "code", color: "#a78bfa" },
  {
    title: "Launch",
    text: "Ship it, measure it, make it better.",
    icon: "rocket",
    color: "#fb7185",
  },
];

const DEMO_CLOSED_MS = 1500;
const DEMO_OPEN_MS = 2600;

/** A fan of frosted glass cards that springs open into a straight row. */
export function GlassFanCards({
  items = DEFAULT_ITEMS,
  angle = 15,
  blur = 14,
  background = "#0b1c2e",
  open,
  defaultOpen = false,
  onOpenChange,
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: GlassFanCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const deckRef = useRef<HTMLDivElement>(null);
  const openAtPress = useRef(true);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [demoOpen, setDemoOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  const demo = autoPlay && open === undefined && !defaultOpen && !touched;
  const isOpen = open ?? (ownOpen || (demo && demoOpen));

  const change = (next: boolean) => {
    setTouched(true);
    if (next !== (open ?? ownOpen)) onOpenChange?.(next);
    setOwnOpen(next);
  };
  const latestChange = useLatest(change);

  useEffect(() => {
    const deck = deckRef.current;
    if (!demo || stopped || !deck) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = (next: boolean) => {
      timer = setTimeout(
        () => {
          setDemoOpen(next);
          run(!next);
        },
        next ? DEMO_CLOSED_MS : DEMO_OPEN_MS,
      );
    };
    const stop = observeVisibility(deck, (visible) => {
      clearTimeout(timer);
      if (visible) run(true);
      else setDemoOpen(false);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [demo, stopped]);

  // Touch has no "leave": a tap anywhere else closes the fan.
  useEffect(() => {
    if (!ownOpen) return undefined;
    const close = (event: globalThis.PointerEvent) => {
      if (!deckRef.current?.contains(event.target as Node)) latestChange.current(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [ownOpen, latestChange]);

  const count = Math.max(1, items.length);
  const middle = (count - 1) / 2;
  const accent = (index: number) => items[index % count]?.color ?? "#60a5fa";

  const handleOver = (event: PointerEvent) => {
    // The deck is as wide as the open row, so only a card itself opens the closed fan.
    if (event.pointerType !== "touch" && (event.target as Element).closest("li")) change(true);
  };
  const handleLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !ownOpen) return;
    change(Boolean(deckRef.current?.querySelector(":focus-visible")));
  };
  const handleFocus = (event: FocusEvent) => {
    if (event.target.matches(":focus-visible")) change(true);
  };
  const handleBlur = (event: FocusEvent) => {
    const deck = deckRef.current;
    if (!deck?.contains(event.relatedTarget) && !deck?.matches(":hover")) change(false);
  };
  const handleClick = (event: MouseEvent, item: GlassFanItem, index: number) => {
    const revealOnly = !openAtPress.current;
    openAtPress.current = true;
    change(true);
    if (revealOnly) event.preventDefault();
    else onSelect?.(item, index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Fan of glass cards"
      defaultRole="group"
      styles={glassFanCardsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-glass-fan-cards-bg": background,
        "--mxac-glass-fan-cards-blur": `${toNumber(blur, 14, 0, 40)}px`,
        "--mxac-glass-fan-cards-angle": `${toNumber(angle, 15, 0, 30)}deg`,
        "--mxac-glass-fan-cards-n": count,
        "--mxac-glass-fan-cards-tuck": Math.min(1, 2 / Math.max(1, count - 1)),
      }}
    >
      <div className="mxac-glass-fan-cards">
        {/* biome-ignore lint/a11y/noStaticElementInteractions: it only watches events of the buttons inside */}
        <div
          ref={deckRef}
          className={`mxac-glass-fan-cards-deck${isOpen ? " mxac-glass-fan-cards-open" : ""}`}
          onPointerOver={handleOver}
          onPointerLeave={handleLeave}
          onPointerDown={(event) => {
            // The demo may open the fan a moment before the finger lands: that is not the user's row.
            openAtPress.current = (isOpen && (!demo || stopped)) || event.pointerType !== "touch";
          }}
          onPointerCancel={() => {
            openAtPress.current = true;
          }}
          onFocus={handleFocus}
          onBlur={handleBlur}
        >
          <div aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="mxac-glass-fan-cards-light"
                style={{ "--mxac-glass-fan-cards-color": accent(index) } as CSSProperties}
              />
            ))}
            {[count - 1, 0].map((index, order) => (
              <div
                key={order === 0 ? "small" : "large"}
                className="mxac-glass-fan-cards-orb"
                style={{ "--mxac-glass-fan-cards-color": accent(index) } as CSSProperties}
              />
            ))}
            <div className="mxac-glass-fan-cards-ring" />
          </div>
          <ul className="mxac-glass-fan-cards-list">
            {items.map((item, index) => {
              const content = (
                <>
                  <span className="mxac-glass-fan-cards-glow" aria-hidden="true" />
                  <span className="mxac-glass-fan-cards-icon" aria-hidden="true">
                    <span className="mxac-glass-fan-cards-glyph">
                      {item.icon === undefined || typeof item.icon === "string" ? (
                        <Icon name={(item.icon ?? "star") as IconName} strokeWidth={1.6} />
                      ) : (
                        item.icon
                      )}
                    </span>
                  </span>
                  <span className="mxac-glass-fan-cards-copy">
                    <span className="mxac-glass-fan-cards-title">{item.title}</span>
                    {item.text ? (
                      <span className="mxac-glass-fan-cards-text">{item.text}</span>
                    ) : null}
                  </span>
                </>
              );
              return (
                <li
                  key={index}
                  className="mxac-glass-fan-cards-slot"
                  style={
                    {
                      "--mxac-glass-fan-cards-i": index - middle,
                      "--mxac-glass-fan-cards-abs": Math.abs(index - middle),
                      "--mxac-glass-fan-cards-color": accent(index),
                    } as CSSProperties
                  }
                >
                  {item.href ? (
                    <a
                      className="mxac-glass-fan-cards-card"
                      href={item.href}
                      draggable={false}
                      onClick={(event) => handleClick(event, item, index)}
                    >
                      {content}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="mxac-glass-fan-cards-card"
                      onClick={(event) => handleClick(event, item, index)}
                    >
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </EffectRoot>
  );
}
