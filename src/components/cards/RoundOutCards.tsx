"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp } from "../core/utils";

export interface RoundOutCardItem {
  title: string;
  text?: string;
  /** Built-in icon in the coloured tab. @default "star" */
  icon?: IconName;
  /** Colour of the tab and of the pour. */
  color?: string;
  /** Turns the card into a link. */
  href?: string;
}

export interface RoundOutCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The cards, one to four. @default three service cards */
  items?: readonly RoundOutCardItem[];
  /** Called when a card is clicked or activated by keyboard. */
  onSelect?: (item: RoundOutCardItem, index: number) => void;
  /** Colour of the card below the tab. @default "#ffffff" */
  cardColor?: string;
  /** Colour of the text before the pour. @default "#1f2540" */
  textColor?: string;
  /** Any CSS background behind the cards, `"transparent"` included. */
  background?: string;
  /** Pour the colour over the cards in turn until someone points at them. @default true */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: readonly RoundOutCardItem[] = [
  {
    title: "Design",
    text: "Interfaces shaped around the people who use them.",
    icon: "palette",
    color: "#07855b",
  },
  {
    title: "Code",
    text: "Fast, tested front ends that stay easy to change.",
    icon: "code",
    color: "#db2777",
  },
  {
    title: "Launch",
    text: "A calm release, with someone watching the numbers.",
    icon: "rocket",
    color: "#5145f0",
  },
];

const DEFAULT_BACKGROUND = "linear-gradient(160deg, #f6f7fc, #dfe3f1)";

/**
 * The coloured sheet, on a card 14 units wide. Its edge turns in at one corner and flares
 * out at the other; the sheet reaches far past the card so the same edge can slide across,
 * and a little past its sides so no light fringe shows there.
 */
const SHEET = {
  column: {
    viewBox: "0 0 14 10",
    d: "M-1-40V4.6H0A2.5 2.5 0 0 0 2.5 7.1H11.2A2.8 2.8 0 0 1 14 9.9H15V-40Z",
  },
  row: {
    viewBox: "0 0 10 10",
    d: "M-40-1H4.5V0A2.5 2.5 0 0 1 7 2.5V7.2A2.8 2.8 0 0 0 9.8 10V11H-40Z",
  },
} as const;
const LAYOUTS = ["column", "row"] as const;

const styles = {
  id: "round-out-cards",
  css: `
.mxac-root .mxac-round-out-cards {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.5em;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-round-out-cards-background);
  color: var(--mxac-round-out-cards-ink);
  font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  font-size: min(calc(100cqw / (var(--mxac-round-out-cards-count) * 15.5 + 1.7)), calc(100cqh / 21.6), 24px);
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-round-out-cards-item {
  --mxac-round-out-cards-on: 0;
  --mxac-round-out-cards-ease: cubic-bezier(0.55, 0.05, 0.2, 1);
  position: relative;
  display: block;
  flex: none;
  box-sizing: border-box;
  width: 14em;
  height: 18.6em;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1.5em;
  outline: none;
  background: none;
  box-shadow: 0 1.1em 2em -0.9em rgba(28, 34, 74, 0.38);
  color: inherit;
  font: inherit;
  letter-spacing: 0;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  touch-action: manipulation;
  transform: translateY(calc(var(--mxac-round-out-cards-on) * -0.35em));
  transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.mxac-root .mxac-round-out-cards-item:is(:hover, :focus-visible, [data-active]) {
  --mxac-round-out-cards-on: 1;
}

.mxac-root .mxac-round-out-cards-item:focus-visible {
  outline: 0.2em solid var(--mxac-round-out-cards-color);
  outline-offset: 0.2em;
}

/* A coloured glow fades in below; the shadow itself is never animated. */
.mxac-root .mxac-round-out-cards-item::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: 0 1.3em 2.2em -0.9em var(--mxac-round-out-cards-color);
  opacity: calc(var(--mxac-round-out-cards-on) * 0.75);
  transition: opacity 0.6s ease;
}

.mxac-root .mxac-round-out-cards-clip {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  border-radius: inherit;
  isolation: isolate;
}

/* Starts below the tab, so no light fringe shows around the coloured corners. */
.mxac-root .mxac-round-out-cards-sheet-base {
  position: absolute;
  inset: 2.2em 0 0;
  display: block;
  background: color-mix(in srgb, var(--mxac-round-out-cards-color) 7%, var(--mxac-round-out-cards-card));
}

.mxac-root .mxac-round-out-cards-pour {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: 14em;
  height: 10em;
  overflow: visible;
  fill: var(--mxac-round-out-cards-color);
  transform: translateY(calc(var(--mxac-round-out-cards-on) * 14.6em));
  transition: transform 0.72s var(--mxac-round-out-cards-ease) calc(var(--mxac-round-out-cards-on) * 0.11s);
}

/* A paler sheet runs ahead on the way down and follows on the way back. */
.mxac-root .mxac-round-out-cards-pour[data-lead] {
  fill: color-mix(in srgb, var(--mxac-round-out-cards-color) 42%, #fff);
  transition-delay: calc((1 - var(--mxac-round-out-cards-on)) * 0.11s);
}

.mxac-root .mxac-round-out-cards-pour[data-layout="row"] {
  display: none;
}

.mxac-root .mxac-round-out-cards-light {
  position: absolute;
  inset: 0;
  display: block;
  background: radial-gradient(120% 80% at 12% 0%, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0) 60%);
}

.mxac-root .mxac-round-out-cards-icon {
  position: absolute;
  top: 1.95em;
  left: 50%;
  display: grid;
  place-items: center;
  width: 3.4em;
  height: 3.4em;
  margin-left: -1.7em;
  color: #fff;
}

.mxac-root .mxac-round-out-cards-icon::before {
  content: "";
  position: absolute;
  inset: 0;
  border: 0.09em solid #fff;
  border-radius: 50%;
  opacity: 0;
  transform: scale(0.7);
}

.mxac-root .mxac-round-out-cards-item:is(:hover, :focus-visible, [data-active]) .mxac-round-out-cards-icon::before {
  animation: mxac-round-out-cards-ring 1.1s cubic-bezier(0.2, 0.7, 0.3, 1) 1 both;
}

.mxac-root .mxac-round-out-cards-icon svg {
  display: block;
  font-size: 3.1em;
  transform: translateY(calc(var(--mxac-round-out-cards-on) * 0.06em)) rotate(calc(var(--mxac-round-out-cards-on) * -8deg)) scale(calc(1 + var(--mxac-round-out-cards-on) * 0.12));
  transition: transform 0.6s cubic-bezier(0.3, 1.6, 0.45, 1);
}

.mxac-root .mxac-round-out-cards-copy {
  position: absolute;
  top: 8.35em;
  left: 1.3em;
  right: 1.3em;
  display: block;
}

.mxac-root .mxac-round-out-cards-title,
.mxac-root .mxac-round-out-cards-text,
.mxac-root .mxac-round-out-cards-go {
  color: color-mix(in srgb, #fff calc(var(--mxac-round-out-cards-on) * 100%), var(--mxac-round-out-cards-tone));
  /* Each line changes as the edge of the sheet passes it: downwards first, upwards on the way back. */
  transition: color 0.3s ease calc(
    var(--mxac-round-out-cards-on) * var(--mxac-round-out-cards-wait) +
    (1 - var(--mxac-round-out-cards-on)) * var(--mxac-round-out-cards-back)
  );
}

.mxac-root .mxac-round-out-cards-title {
  --mxac-round-out-cards-tone: var(--mxac-round-out-cards-ink);
  --mxac-round-out-cards-wait: 0.2s;
  --mxac-round-out-cards-back: 0.26s;
  display: block;
  overflow: hidden;
  font-size: calc(1.5em * var(--mxac-round-out-cards-fit, 1));
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-round-out-cards-text {
  --mxac-round-out-cards-tone: color-mix(in srgb, var(--mxac-round-out-cards-ink) 76%, var(--mxac-round-out-cards-card));
  --mxac-round-out-cards-wait: 0.28s;
  --mxac-round-out-cards-back: 0.14s;
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  margin-top: 0.4em;
  font-size: 0.93em;
  line-height: 1.45;
  text-wrap: balance;
}

.mxac-root .mxac-round-out-cards-go {
  --mxac-round-out-cards-tone: var(--mxac-round-out-cards-color);
  --mxac-round-out-cards-wait: 0.38s;
  --mxac-round-out-cards-back: 0.05s;
  position: absolute;
  bottom: 0.85em;
  left: 50%;
  display: grid;
  place-items: center;
  width: 2.1em;
  height: 2.1em;
  margin-left: -1.05em;
}

.mxac-root .mxac-round-out-cards-go svg {
  display: block;
  font-size: 1.5em;
  transform: translateX(calc(var(--mxac-round-out-cards-on) * 0.3em));
  transition: transform 0.6s cubic-bezier(0.3, 1.5, 0.45, 1) 0.15s;
}

/* Small boxes keep the icon, the title and the arrow. */
@container (min-aspect-ratio: 1/1) and ((max-width: 560px) or (max-height: 250px)) {
  .mxac-root .mxac-round-out-cards {
    gap: 0.9em;
    font-size: min(calc(100cqw / (var(--mxac-round-out-cards-count) * 9.9 + 1.1)), calc(100cqh / 15));
  }
  .mxac-root .mxac-round-out-cards-item { width: 9em; height: 13em; border-radius: 1.1em; }
  .mxac-root .mxac-round-out-cards-pour { width: 9em; height: 6.43em; transform: translateY(calc(var(--mxac-round-out-cards-on) * 10.6em)); }
  .mxac-root .mxac-round-out-cards-icon { top: 0.85em; width: 2.8em; height: 2.8em; margin-left: -1.4em; }
  .mxac-root .mxac-round-out-cards-icon svg { font-size: 2.5em; }
  .mxac-root .mxac-round-out-cards-copy { top: 6.2em; left: 0.6em; right: 0.6em; }
  .mxac-root .mxac-round-out-cards-title { font-size: calc(1.35em * var(--mxac-round-out-cards-word)); max-height: 2.4em; line-height: 1.2; white-space: normal; overflow-wrap: anywhere; }
  .mxac-root .mxac-round-out-cards-text { display: none; }
  .mxac-root .mxac-round-out-cards-go { bottom: 1.2em; }
}

/* Tall boxes: cards lie on their side and the colour runs to the right. */
@container (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-round-out-cards[data-many] {
    flex-direction: column;
    gap: 1.1em;
    font-size: min(calc(100cqw / 22.8), calc(100cqh / (var(--mxac-round-out-cards-count) * 11.1 + 1.2)), 24px);
  }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-item { width: 21em; height: 10em; border-radius: 1.4em; text-align: left; }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-sheet-base { inset: 0 0 0 2.2em; }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-pour { width: 10em; height: 10em; transform: translateX(calc(var(--mxac-round-out-cards-on) * 17em)); }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-pour[data-layout="column"] { display: none; }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-pour[data-layout="row"] { display: block; }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-icon { top: 3.3em; left: 1.8em; width: 3.4em; height: 3.4em; margin: 0; }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-icon svg { font-size: 3em; }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-copy { top: 50%; left: 8.4em; right: 1.2em; transform: translateY(-50%); }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-title { padding-right: 1.4em; font-size: calc(1.4em * var(--mxac-round-out-cards-fit)); }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-text { display: -webkit-box; margin-top: 0.25em; line-height: 1.4; text-wrap: wrap; }
  .mxac-root .mxac-round-out-cards[data-many] .mxac-round-out-cards-go { top: 0.7em; right: 0.7em; bottom: auto; left: auto; margin: 0; }
}

@keyframes mxac-round-out-cards-ring {
  0% { opacity: 0; transform: scale(0.7); }
  15% { opacity: 0.8; }
  100% { opacity: 0; transform: scale(1.75); }
}
`,
};

const longestWord = (text: string) => Math.max(1, ...text.split(/\s+/).map((word) => word.length));

const STEPS_PER_CARD = 140;
const STEPS_POURED = 100;

/** Marks the card the demo is showing; -1 clears it. Set on the nodes, so nothing re-renders. */
function showActive(list: Element | null, active: number) {
  Array.from(list?.children ?? []).forEach((child, index) => {
    child.toggleAttribute("data-active", index === active);
  });
}

/** Service cards whose coloured tab curves into the card and pours down over it on hover. */
export function RoundOutCards({
  items = DEFAULT_ITEMS,
  onSelect,
  cardColor = "#ffffff",
  textColor = "#1f2540",
  background = DEFAULT_BACKGROUND,
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: RoundOutCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(STEPS_PER_CARD - 50);
  const [used, setUsed] = useState(false);
  const cards = items.slice(0, 4);
  const demo = autoPlay && !used && cards.length > 0;

  useVisibleLoop(
    listRef,
    () => {
      stepRef.current += 1;
      const step = stepRef.current % STEPS_PER_CARD;
      if (step === 0) {
        showActive(
          listRef.current,
          (Math.floor(stepRef.current / STEPS_PER_CARD) - 1) % cards.length,
        );
      } else if (step === STEPS_POURED) showActive(listRef.current, -1);
    },
    { moving: demo && !stopped },
  );

  useEffect(() => {
    if (!demo) showActive(listRef.current, -1);
  }, [demo]);

  const takeOver = () => setUsed(true);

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
        "--mxac-round-out-cards-count": Math.max(1, cards.length),
        "--mxac-round-out-cards-card": cardColor,
        "--mxac-round-out-cards-ink": textColor,
        "--mxac-round-out-cards-background": background,
      }}
    >
      <div className="mxac-round-out-cards" data-many={cards.length > 1 || undefined} ref={listRef}>
        {cards.map((item, index) => {
          const shared = {
            className: "mxac-round-out-cards-item",
            style: {
              "--mxac-round-out-cards-color":
                item.color ?? DEFAULT_ITEMS[index % DEFAULT_ITEMS.length]!.color,
              // Long titles shrink a little before they are cut off. Small cards break them, so
              // there the longest word counts.
              "--mxac-round-out-cards-fit": clamp(12 / Math.max(1, item.title.length), 0.72, 1),
              "--mxac-round-out-cards-word": clamp(9 / longestWord(item.title), 0.6, 1),
            } as CSSProperties,
            onClick: () => onSelect?.(item, index),
            onPointerEnter: used ? undefined : takeOver,
            onFocus: used ? undefined : takeOver,
          };
          const content: ReactNode = (
            <>
              <span className="mxac-round-out-cards-clip" aria-hidden="true">
                <span className="mxac-round-out-cards-sheet-base" />
                {[true, false].map((lead) =>
                  LAYOUTS.map((layout) => (
                    <svg
                      className="mxac-round-out-cards-pour"
                      data-layout={layout}
                      data-lead={lead || undefined}
                      viewBox={SHEET[layout].viewBox}
                      aria-hidden="true"
                      key={`${layout}${lead}`}
                    >
                      <path d={SHEET[layout].d} />
                    </svg>
                  )),
                )}
                <span className="mxac-round-out-cards-light" />
              </span>
              <span className="mxac-round-out-cards-icon">
                <Icon name={item.icon ?? "star"} strokeWidth={1.3} />
              </span>
              <span className="mxac-round-out-cards-copy">
                <span className="mxac-round-out-cards-title">{item.title}</span>
                {item.text ? <span className="mxac-round-out-cards-text">{item.text}</span> : null}
              </span>
              <span className="mxac-round-out-cards-go">
                <Icon name="arrowRight" strokeWidth={2} />
              </span>
            </>
          );
          return item.href ? (
            <a {...shared} href={item.href} key={index}>
              {content}
            </a>
          ) : (
            <button {...shared} type="button" key={index}>
              {content}
            </button>
          );
        })}
      </div>
    </EffectRoot>
  );
}
