"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, readableOn, toInt } from "../core/utils";

export interface SlicedButtonItem {
  label: string;
  /** Label behind the slices. Defaults to `label`. */
  hoverLabel?: string;
  /** Colour of the slices. */
  color?: string;
  /** Text on the slices. Dark or white by default, whichever reads better on `color`. */
  textColor?: string;
  /** Colour behind the slices. */
  hoverColor?: string;
  /** Text behind the slices. Dark or white by default, like `textColor`. */
  hoverTextColor?: string;
  /** Renders a link instead of a button. */
  href?: string;
}

export interface SlicedButtonProps extends Omit<BaseProps, "onSelect"> {
  /** The buttons. Pass one item for a single button. */
  items?: readonly SlicedButtonItem[];
  /** Number of horizontal strips (2–14). @default 7 */
  slices?: number;
  /** How long one strip travels, in milliseconds. @default 560 */
  duration?: number;
  /** Delay between neighbouring strips, in milliseconds. @default 38 */
  stagger?: number;
  /** Stage behind the buttons; any CSS background, `"transparent"` too. */
  background?: string;
  /** Open the buttons in turn until someone uses them. @default true */
  autoPlay?: boolean;
  /** Called when a button is pressed. */
  onSelect?: (item: SlicedButtonItem, index: number) => void;
}

const DEFAULT_ITEMS: readonly SlicedButtonItem[] = [
  {
    label: "Take a look",
    hoverLabel: "Right this way",
    color: "#f3eee3",
    textColor: "#17151a",
    hoverColor: "#ffc93d",
    hoverTextColor: "#1f1603",
  },
  {
    label: "Get tickets",
    hoverLabel: "Save my seat",
    color: "#ff5533",
    textColor: "#1c0a05",
    hoverColor: "#f3eee3",
    hoverTextColor: "#17151a",
  },
  {
    label: "Play trailer",
    hoverLabel: "Lights off",
    color: "#35323d",
    textColor: "#f3eee3",
    hoverColor: "#86e8c8",
    hoverTextColor: "#08211a",
  },
];

const DEFAULT_BACKGROUND =
  "radial-gradient(90% 120% at 50% 0%, #24212b 0%, #141218 62%, #100e13 100%)";
/** Widest a button gets, in em. */
const MAX_UNIT = 18;

/** Shift in the half-cut resting pose, in percent. Slight in the middle, so the label stays readable. */
function cutOffset(slice: number, count: number): string {
  const edge = Math.max(0, Math.abs(((slice + 0.5) / count) * 2 - 1) - 0.3) / 0.7;
  return `${(0.6 + edge ** 1.4 * (slice % 2 === 1 ? 19 : 12)).toFixed(2)}%`;
}

const styles = {
  id: "sliced-button",
  css: `
.mxac-root .mxac-sliced-button {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  /* The side padding leaves room for exactly --cols buttons, so a short last row is centred. */
  justify-content: center;
  align-content: safe center;
  padding: 1em max(1.3em, calc((100cqw - (var(--mxac-sliced-button-cols) * (var(--mxac-sliced-button-unit) + 2.7) - 2.7) * 1em) / 2 - 1px));
  --mxac-sliced-button-width: calc((100% - (var(--mxac-sliced-button-cols) - 1) * 2.7em) / var(--mxac-sliced-button-cols) - 0.1px);
  gap: 1.7em 2.7em;
  overflow: auto;
  scrollbar-width: none;
  background: var(--mxac-sliced-button-background);
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(11px, min(100cqw / ((var(--mxac-sliced-button-unit) + 2.9) * var(--mxac-sliced-button-cols) + 0.6), 7.4cqh, 84cqh / (5.3 * var(--mxac-sliced-button-rows))), 32px);
}
.mxac-root .mxac-sliced-button-item {
  position: relative;
  display: block;
  flex: none;
  box-sizing: border-box;
  width: min(var(--mxac-sliced-button-unit) * 1em, var(--mxac-sliced-button-width));
  height: 3.6em;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0.22em;
  background: none;
  appearance: none;
  color: inherit;
  font: inherit;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  outline: 0 solid transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
  transition: transform 260ms cubic-bezier(0.2, 1.4, 0.4, 1);
}
.mxac-root .mxac-sliced-button-item:active {
  transform: scale(0.965);
  transition-duration: 80ms;
}
/* Inside the button: outside it the ring would run into the parked strips. */
.mxac-root .mxac-sliced-button-item:focus-visible::after {
  content: "";
  position: absolute;
  inset: 0.34em;
  border: 0.12em solid var(--mxac-sliced-button-hover-ink);
  border-radius: inherit;
  pointer-events: none;
}
.mxac-root .mxac-sliced-button-face {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: inherit;
  padding: 0 0.7em;
  font-weight: 800;
  font-size: 1em;
  line-height: 1.2;
  letter-spacing: -0.012em;
  white-space: normal;
}
.mxac-root .mxac-sliced-button-text {
  display: -webkit-box;
  max-width: calc(100% + 0.12em);
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-height: 1.12;
  /* Keeps the clipping clear of descenders and accents without moving the label. */
  margin: -0.14em -0.06em;
  padding: 0.14em 0.06em;
  overflow-wrap: anywhere;
  text-wrap: balance;
  font-size: 1.42em;
}
.mxac-root .mxac-sliced-button-item[data-mxac-sliced-button-long] .mxac-sliced-button-text {
  font-size: 1em;
}
.mxac-root .mxac-sliced-button-back {
  /* A hair smaller, so its colour does not fringe the closed button. */
  inset: 1px;
  overflow: hidden;
  background: var(--mxac-sliced-button-hover);
  color: var(--mxac-sliced-button-hover-ink);
}
.mxac-root .mxac-sliced-button-back .mxac-sliced-button-text {
  transform: scale(0.86);
  transition: transform calc(var(--mxac-sliced-button-duration) * 1.3) cubic-bezier(0.2, 0.9, 0.25, 1);
}
/* Wider than the button, so the far ends of the parked strips stay visible as teeth. */
.mxac-root .mxac-sliced-button-strips {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  clip-path: inset(0 -0.92em);
  filter: drop-shadow(0 0.12em 0 rgb(0 0 0 / 0.2));
  pointer-events: none;
  visibility: hidden;
  transition: visibility 0s linear var(--mxac-sliced-button-settle);
}
/* Seams between the strips would show as steps in the letters, so a closed button is one piece. */
.mxac-root .mxac-sliced-button-whole {
  background: var(--mxac-sliced-button-color);
  box-shadow: 0 0.12em 0 rgb(0 0 0 / 0.2);
  color: var(--mxac-sliced-button-ink);
  transition: visibility 0s linear var(--mxac-sliced-button-settle);
}
.mxac-root .mxac-sliced-button-item:is(:hover, :focus-visible, [data-mxac-sliced-button-open], [data-mxac-sliced-button-cut], [data-mxac-sliced-button-snap]) .mxac-sliced-button-strips {
  visibility: visible;
  transition-delay: 0s;
}
.mxac-root .mxac-sliced-button-item:is(:hover, :focus-visible, [data-mxac-sliced-button-open], [data-mxac-sliced-button-cut], [data-mxac-sliced-button-snap]) .mxac-sliced-button-whole {
  visibility: hidden;
  transition-delay: 0s;
}
.mxac-root .mxac-sliced-button-strip {
  background: var(--mxac-sliced-button-color);
  color: var(--mxac-sliced-button-ink);
  clip-path: inset(var(--mxac-sliced-button-top) 0 var(--mxac-sliced-button-bottom) 0);
  transform: translateX(0);
  transition: transform calc(var(--mxac-sliced-button-duration) * 0.86) cubic-bezier(0.3, 1.32, 0.5, 1);
  transition-delay: calc(var(--mxac-sliced-button-order) * var(--mxac-sliced-button-stagger));
}
.mxac-root .mxac-sliced-button-item[data-mxac-sliced-button-cut] .mxac-sliced-button-strip {
  transform: translateX(calc(var(--mxac-sliced-button-side) * var(--mxac-sliced-button-cut)));
}
.mxac-root .mxac-sliced-button-item:is(:hover, :focus-visible, [data-mxac-sliced-button-open]) .mxac-sliced-button-strip {
  transform: translateX(calc(var(--mxac-sliced-button-side) * (100% + 0.3em)));
  transition-duration: var(--mxac-sliced-button-duration);
  transition-timing-function: cubic-bezier(0.66, 0, 0.16, 1);
}
.mxac-root .mxac-sliced-button-item:is(:hover, :focus-visible, [data-mxac-sliced-button-open]) .mxac-sliced-button-back .mxac-sliced-button-text {
  transform: scale(1);
}
/* A press slams the strips shut for a moment. */
.mxac-root .mxac-sliced-button-item[data-mxac-sliced-button-snap] .mxac-sliced-button-strip {
  transform: translateX(0);
  transition-duration: 130ms;
  transition-delay: 0s;
  transition-timing-function: cubic-bezier(0.5, 0, 0.2, 1);
}
@container (max-width: 540px) or (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-sliced-button {
    padding-inline: max(1.3em, calc((100cqw - (var(--mxac-sliced-button-narrow-cols) * (var(--mxac-sliced-button-unit) + 2.6) - 2.6) * 1em) / 2 - 1px));
    --mxac-sliced-button-width: calc((100% - (var(--mxac-sliced-button-narrow-cols) - 1) * 2.6em) / var(--mxac-sliced-button-narrow-cols) - 0.1px);
    gap: clamp(0.75em, 3.4cqh, 1.5em) 2.6em;
    font-size: clamp(11px, min(92cqw / ((var(--mxac-sliced-button-unit) + 2.7) * var(--mxac-sliced-button-narrow-cols)), 90cqh / (3.95 * var(--mxac-sliced-button-narrow-rows))), 30px);
  }
  .mxac-root .mxac-sliced-button-item {
    height: 3.1em;
  }
}
@container (max-aspect-ratio: 3/4) {
  .mxac-root .mxac-sliced-button {
    gap: 1.9em 2.6em;
    font-size: clamp(11px, min(92cqw / ((var(--mxac-sliced-button-unit) + 2.7) * var(--mxac-sliced-button-narrow-cols)), 88cqh / (6 * var(--mxac-sliced-button-narrow-rows))), 34px);
  }
  .mxac-root .mxac-sliced-button-item {
    height: 4em;
  }
}
`,
};

const OPEN = "data-mxac-sliced-button-open";
const CUT = "data-mxac-sliced-button-cut";
const SNAP = "data-mxac-sliced-button-snap";

/** Solid buttons made of thin strips that slide apart left and right to show a second face. */
export function SlicedButton({
  items = DEFAULT_ITEMS,
  slices = 7,
  duration = 560,
  stagger = 38,
  background = DEFAULT_BACKGROUND,
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: SlicedButtonProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const sliceCount = toInt(slices, 7, 2, 14);
  const durationMs = toInt(duration, 560, 80, 4000);
  const staggerMs = toInt(stagger, 38, 0, 400);

  const count = Math.max(1, items.length);
  const cols = count === 4 ? 2 : Math.min(3, count);
  const needs = items.map(
    (item) => Math.max(item.label.length, item.hoverLabel?.length ?? 0) * 0.8 + 1.6,
  );
  // All buttons get the width, in em, that the longest label needs. Past the cap a label wraps
  // in smaller type instead of shrinking every other button.
  const unit = clamp(Math.max(0, ...needs), 10.4, MAX_UNIT);
  const narrowCols = count > 4 && unit < 13 ? 2 : 1;

  // Opens one button after the other while nobody is using them.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const clear = () => {
      for (const node of stage.querySelectorAll(`[${OPEN}], [${CUT}]`)) {
        node.removeAttribute(OPEN);
        node.removeAttribute(CUT);
      }
    };
    if (!autoPlay) clear();
    if (stopped || !autoPlay) return undefined;

    let turn = 0;
    let quietUntil = 0;
    const onUse = () => {
      quietUntil = performance.now() + 4000;
      clear();
    };
    const timer = setInterval(() => {
      if (performance.now() < quietUntil || stage.matches(":hover, :has(:focus-visible)")) return;
      if (document.hidden || stage.closest("[data-mxac-offscreen]")) return;
      clear();
      // Every other beat is a rest, so the strips are seen closing too.
      if (turn % 2 === 0) {
        const buttons = stage.children;
        buttons[(turn / 2) % buttons.length]?.setAttribute(OPEN, "");
      }
      turn += 1;
    }, 1350);

    const events = new AbortController();
    stage.addEventListener("pointermove", onUse, { signal: events.signal });
    stage.addEventListener("pointerdown", onUse, { signal: events.signal });
    stage.addEventListener("focusin", onUse, { signal: events.signal });
    return () => {
      clearInterval(timer);
      events.abort();
    };
  }, [autoPlay, stopped]);

  // Transitions ignore animation-play-state: hold them where they are.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !stopped) return undefined;
    const held = stage.getAnimations({ subtree: true });
    for (const animation of held) animation.pause();
    return () => {
      for (const animation of held) if (animation.playState === "paused") animation.play();
    };
  }, [stopped]);

  const snapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(snapTimer.current), []);

  const press = (button: HTMLElement, index: number) => {
    const item = items[index];
    if (!stopped) {
      clearTimeout(snapTimer.current);
      for (const node of stageRef.current?.querySelectorAll(`[${SNAP}]`) ?? []) {
        node.removeAttribute(SNAP);
      }
      button.setAttribute(SNAP, "");
      snapTimer.current = setTimeout(() => button.removeAttribute(SNAP), 170);
    }
    if (item) onSelect?.(item, index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={340}
      label={count > 1 ? "Sliced buttons" : "Sliced button"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-sliced-button-background": background,
        "--mxac-sliced-button-duration": `${durationMs}ms`,
        "--mxac-sliced-button-stagger": `${staggerMs}ms`,
        "--mxac-sliced-button-settle": `${Math.round(durationMs * 0.86 + staggerMs * (sliceCount - 1))}ms`,
        "--mxac-sliced-button-unit": unit,
        "--mxac-sliced-button-cols": cols,
        "--mxac-sliced-button-rows": Math.ceil(count / cols),
        "--mxac-sliced-button-narrow-cols": narrowCols,
        "--mxac-sliced-button-narrow-rows": Math.ceil(count / narrowCols),
      }}
    >
      <div className="mxac-sliced-button" ref={stageRef}>
        {items.map((item, index) => {
          const shared = {
            className: "mxac-sliced-button-item",
            "aria-label": item.label,
            "data-mxac-sliced-button-long": needs[index]! > MAX_UNIT ? "" : undefined,
            [CUT]: autoPlay && index === 0 ? "" : undefined,
            style: {
              "--mxac-sliced-button-color": item.color ?? "#f3eee3",
              "--mxac-sliced-button-ink": item.textColor ?? readableOn(item.color ?? "#f3eee3"),
              "--mxac-sliced-button-hover": item.hoverColor ?? "#ff5533",
              "--mxac-sliced-button-hover-ink":
                item.hoverTextColor ?? readableOn(item.hoverColor ?? "#ff5533"),
            } as CSSProperties,
          };
          const content = (
            <>
              <span className="mxac-sliced-button-face mxac-sliced-button-back" aria-hidden="true">
                <span className="mxac-sliced-button-text">{item.hoverLabel ?? item.label}</span>
              </span>
              <span className="mxac-sliced-button-strips" aria-hidden="true">
                {Array.from({ length: sliceCount }, (_, slice) => (
                  <span
                    className="mxac-sliced-button-face mxac-sliced-button-strip"
                    key={slice}
                    style={
                      {
                        "--mxac-sliced-button-order": slice,
                        "--mxac-sliced-button-side": slice % 2 === 0 ? -1 : 1,
                        "--mxac-sliced-button-cut": cutOffset(slice, sliceCount),
                        "--mxac-sliced-button-top": `${(slice / sliceCount) * 100}%`,
                        // Overlaps the next strip a little, or hairlines show between them.
                        "--mxac-sliced-button-bottom":
                          slice === sliceCount - 1
                            ? "0%"
                            : `calc(${(1 - (slice + 1) / sliceCount) * 100}% - 1px)`,
                      } as CSSProperties
                    }
                  >
                    <span className="mxac-sliced-button-text">{item.label}</span>
                  </span>
                ))}
              </span>
              <span className="mxac-sliced-button-face mxac-sliced-button-whole" aria-hidden="true">
                <span className="mxac-sliced-button-text">{item.label}</span>
              </span>
            </>
          );
          return item.href ? (
            <a
              {...shared}
              key={index}
              href={item.href}
              onClick={(event) => press(event.currentTarget, index)}
            >
              {content}
            </a>
          ) : (
            <button
              {...shared}
              key={index}
              type="button"
              onClick={(event) => press(event.currentTarget, index)}
            >
              {content}
            </button>
          );
        })}
      </div>
    </EffectRoot>
  );
}
