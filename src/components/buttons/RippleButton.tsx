"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, type Point, readableOn, toInt } from "../core/utils";
import {
  CENTER,
  coverRadius,
  drainTo,
  fillFrom,
  ON,
  pointIn,
  readCircle,
} from "./RippleButtonCircle";

export interface RippleButtonItem {
  label: string;
  /** Colour of the ripple. */
  color?: string;
  /** Text on the ripple. Dark or white by default, whichever reads better on a hex `color`. */
  hoverTextColor?: string;
  /** Icon after the label. Pass `null` for none. */
  icon?: IconName | null;
  /** Renders a link instead of a button. */
  href?: string;
}

export interface RippleButtonProps extends Omit<BaseProps, "onSelect"> {
  /** The buttons. Pass one item for a single button. */
  items?: readonly RippleButtonItem[];
  /** Time the ripple takes to fill a button, in milliseconds. @default 720 */
  duration?: number;
  /** Text and outline of a resting button. @default "#1a181d" */
  textColor?: string;
  /** Stage behind the buttons; any CSS background, `"transparent"` too. */
  background?: string;
  /** Play ripples by themselves until someone uses the buttons. @default true */
  autoPlay?: boolean;
  /** Called when a button is pressed. */
  onSelect?: (item: RippleButtonItem, index: number) => void;
}

const DEFAULT_ITEMS: readonly RippleButtonItem[] = [
  { label: "Get started", color: "#2f4bff", icon: "arrowRight" },
  { label: "Say hello", color: "#d93a14", icon: "chat" },
  { label: "Save for later", color: "#0c7a5b", icon: "heart" },
];

const DEFAULT_BACKGROUND = "linear-gradient(160deg, #f7f4ec 0%, #ece7da 100%)";

const styles = {
  id: "ripple-button",
  css: `
.mxac-root .mxac-ripple-button {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  /* The side padding leaves room for exactly --cols buttons, so a short last row is centred. */
  justify-content: center;
  align-content: safe center;
  padding: 1em max(1em, calc((100cqw - (var(--mxac-ripple-button-cols) * (var(--mxac-ripple-button-unit) + 1.6) - 1.6) * 1em) / 2 - 1px));
  --mxac-ripple-button-width: calc((100% - (var(--mxac-ripple-button-cols) - 1) * 1.6em) / var(--mxac-ripple-button-cols) - 0.1px);
  gap: 1.5em 1.6em;
  overflow: auto;
  scrollbar-width: none;
  background: var(--mxac-ripple-button-background);
  color: var(--mxac-ripple-button-ink);
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(11px, min(100cqw / ((var(--mxac-ripple-button-unit) + 1.6) * var(--mxac-ripple-button-cols) + 1.6), 8cqh, 84cqh / (5.1 * var(--mxac-ripple-button-rows))), 34px);
}
.mxac-root .mxac-ripple-button-item {
  position: relative;
  display: block;
  flex: none;
  box-sizing: border-box;
  width: min(var(--mxac-ripple-button-unit) * 1em, var(--mxac-ripple-button-width));
  height: 3.7em;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 99em;
  background: none;
  appearance: none;
  color: inherit;
  font: inherit;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  outline: 0 solid transparent;
  outline-offset: 0.2em;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
  transition: transform 320ms cubic-bezier(0.2, 1.5, 0.4, 1);
}
.mxac-root .mxac-ripple-button-item:active {
  transform: scale(0.96);
  transition-duration: 90ms;
}
.mxac-root .mxac-ripple-button-item:focus-visible {
  outline: 0.13em solid var(--mxac-ripple-button-color);
}
.mxac-root .mxac-ripple-button-item::before {
  content: "";
  position: absolute;
  inset: 0;
  border: max(1.5px, 0.085em) solid currentColor;
  border-radius: inherit;
}
.mxac-root .mxac-ripple-button-label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.55em;
  padding: 0 1em;
  border-radius: inherit;
  font-weight: 650;
  line-height: 1.2;
  white-space: normal;
}
.mxac-root .mxac-ripple-button-text {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-height: 1.12;
  /* Keeps the clipping clear of descenders and accents without moving the label. */
  margin: -0.14em -0.06em;
  padding: 0.14em 0.06em;
  overflow-wrap: anywhere;
  text-wrap: balance;
  font-size: 1.36em;
  letter-spacing: -0.015em;
}
.mxac-root .mxac-ripple-button-item[data-mxac-ripple-button-long] .mxac-ripple-button-text {
  font-size: 1em;
}
.mxac-root .mxac-ripple-button-label svg {
  flex: none;
  width: 1.3em;
  height: 1.3em;
  transition: transform 480ms cubic-bezier(0.2, 1.4, 0.4, 1);
}
.mxac-root .mxac-ripple-button-item[data-mxac-ripple-button-on] .mxac-ripple-button-label svg {
  transform: translateX(0.18em) scale(1.08);
}
/* Two circles from the same point: a pale one runs ahead of the solid one. */
.mxac-root .mxac-ripple-button-wave,
.mxac-root .mxac-ripple-button-fill {
  background: var(--mxac-ripple-button-color);
  color: var(--mxac-ripple-button-on-color);
  clip-path: circle(var(--mxac-ripple-button-r, 0%) at var(--mxac-ripple-button-x, 50%) var(--mxac-ripple-button-y, 50%));
  pointer-events: none;
}
.mxac-root .mxac-ripple-button-wave {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: inherit;
  opacity: 0.3;
  transition: clip-path calc(var(--mxac-ripple-button-duration) * 1.1) cubic-bezier(0.3, 0, 0.3, 1);
}
.mxac-root .mxac-ripple-button-fill {
  transition: clip-path calc(var(--mxac-ripple-button-duration) * 0.72) cubic-bezier(0.55, 0, 0.35, 1);
}
.mxac-root .mxac-ripple-button-item[data-mxac-ripple-button-on] .mxac-ripple-button-wave {
  transition: clip-path calc(var(--mxac-ripple-button-duration) * 0.72) cubic-bezier(0.2, 0.5, 0.3, 1);
}
.mxac-root .mxac-ripple-button-item[data-mxac-ripple-button-on] .mxac-ripple-button-fill {
  transition: clip-path var(--mxac-ripple-button-duration) cubic-bezier(0.34, 0.12, 0.2, 1);
}
.mxac-root .mxac-ripple-button-item[data-mxac-ripple-button-jump] :is(.mxac-ripple-button-wave, .mxac-ripple-button-fill) {
  transition: none;
}
.mxac-root .mxac-ripple-button-rings {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
}
.mxac-root .mxac-ripple-button-ring {
  position: absolute;
  display: block;
  border: 0.5em solid var(--mxac-ripple-button-on-color);
  border-radius: 50%;
  opacity: 0;
}
.mxac-root .mxac-ripple-button-echo {
  position: absolute;
  inset: 0;
  display: block;
  border: 0.12em solid var(--mxac-ripple-button-color);
  border-radius: inherit;
  opacity: 0;
  pointer-events: none;
}
@container (max-width: 540px) or (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-ripple-button {
    padding-inline: max(1em, calc((100cqw - (var(--mxac-ripple-button-narrow-cols) * (var(--mxac-ripple-button-unit) + 1) - 1) * 1em) / 2 - 1px));
    --mxac-ripple-button-width: calc((100% - (var(--mxac-ripple-button-narrow-cols) - 1) * 1em) / var(--mxac-ripple-button-narrow-cols) - 0.1px);
    gap: clamp(0.7em, 3.4cqh, 1.5em) 1em;
    font-size: clamp(11px, min(92cqw / ((var(--mxac-ripple-button-unit) + 1) * var(--mxac-ripple-button-narrow-cols)), 90cqh / (4.1 * var(--mxac-ripple-button-narrow-rows))), 30px);
  }
  .mxac-root .mxac-ripple-button-item {
    height: 3.2em;
  }
}
@container (max-aspect-ratio: 3/4) {
  .mxac-root .mxac-ripple-button {
    gap: 1.5em 1em;
    font-size: clamp(11px, min(90cqw / ((var(--mxac-ripple-button-unit) + 1) * var(--mxac-ripple-button-narrow-cols)), 88cqh / (5.5 * var(--mxac-ripple-button-narrow-rows))), 34px);
  }
  .mxac-root .mxac-ripple-button-item {
    height: 3.9em;
  }
}
`,
};

const RING_COUNT = 3;
/** Widest a button gets, in em. */
const MAX_UNIT = 20;
/** Where the automatic ripples enter and leave, in percent of the button. */
const AUTO_PATHS: readonly (readonly [Point, Point])[] = [
  [
    { x: 4, y: 20 },
    { x: 88, y: 96 },
  ],
  [
    { x: 34, y: 0 },
    { x: 97, y: 40 },
  ],
  [
    { x: 92, y: 100 },
    { x: 14, y: 4 },
  ],
];

/** Pill buttons that fill with colour from where the pointer enters and drain to where it leaves. */
export function RippleButton({
  items = DEFAULT_ITEMS,
  duration = 720,
  textColor = "#1a181d",
  background = DEFAULT_BACKGROUND,
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: RippleButtonProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const durationMs = toInt(duration, 720, 80, 4000);
  const live = useLatest({ items, onSelect, stopped });

  const count = Math.max(1, items.length);
  const cols = count === 4 ? 2 : Math.min(3, count);
  // All buttons get the width, in em, that the longest label needs. Past the cap a label wraps
  // in smaller type instead of shrinking every other button.
  const needs = items.map((item) => item.label.length * 0.75 + 4.2);
  const unit = clamp(Math.max(0, ...needs), 10.5, MAX_UNIT);
  const narrowCols = count > 4 && unit < 13 ? 2 : 1;

  // One set of listeners on the stage serves every button.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const drains = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
    let ringIndex = 0;
    const buttonOf = (event: Event) =>
      (event.target as Element).closest<HTMLElement>(".mxac-ripple-button-item");
    const open = (button: HTMLElement, at: Point) => {
      clearTimeout(drains.get(button));
      drains.delete(button);
      fillFrom(button, at);
    };

    const onOver = (event: PointerEvent) => {
      const button = buttonOf(event);
      if (!button || button.contains(event.relatedTarget as Node | null)) return;
      if (button.matches(":focus-visible")) return;
      open(button, pointIn(button, event));
    };
    const onOut = (event: PointerEvent) => {
      const button = buttonOf(event);
      if (!button || button.contains(event.relatedTarget as Node | null)) return;
      if (button.matches(":focus-visible")) return;
      const at = pointIn(button, event);
      clearTimeout(drains.get(button));
      // A tap is over at once; give its ripple time to be seen.
      const wait = event.pointerType === "mouse" ? 0 : 560;
      if (wait === 0) drainTo(button, at);
      else
        drains.set(
          button,
          setTimeout(() => drainTo(button, at), wait),
        );
    };
    const onFocusIn = (event: FocusEvent) => {
      const button = buttonOf(event);
      if (button?.matches(":focus-visible")) open(button, CENTER);
    };
    const onFocusOut = (event: FocusEvent) => {
      const button = buttonOf(event);
      if (button?.hasAttribute(ON) && !button.matches(":hover")) drainTo(button, CENTER);
    };
    const onClick = (event: MouseEvent) => {
      const button = buttonOf(event);
      if (!button || live.current.stopped) return;
      // detail is 0 when the click comes from the keyboard.
      const at = event.detail === 0 ? CENTER : pointIn(button, event);
      const size = coverRadius(button, at) * 0.01 * Math.SQRT2;
      const diameter = size * Math.hypot(button.offsetWidth, button.offsetHeight);
      const rings = button.querySelectorAll<HTMLElement>(".mxac-ripple-button-ring");
      const ring = rings[ringIndex % rings.length];
      ringIndex += 1;
      if (ring) {
        ring.style.width = `${diameter}px`;
        ring.style.height = `${diameter}px`;
        ring.style.left = `calc(${at.x}% - ${diameter / 2}px)`;
        ring.style.top = `calc(${at.y}% - ${diameter / 2}px)`;
        ring.animate(
          [
            { transform: "scale(0)", opacity: 0.95 },
            { transform: "scale(0.62)", opacity: 0.6, offset: 0.55 },
            { transform: "scale(1)", opacity: 0 },
          ],
          { duration: 760, easing: "cubic-bezier(0.15, 0.6, 0.35, 1)" },
        );
      }
      button.querySelector(".mxac-ripple-button-echo")?.animate(
        [
          { transform: "scale(1)", opacity: 0.8 },
          { transform: "scale(1.07, 1.28)", opacity: 0 },
        ],
        { duration: 620, delay: 120, easing: "cubic-bezier(0.15, 0.7, 0.3, 1)" },
      );
    };

    const events = new AbortController();
    const { signal } = events;
    stage.addEventListener("pointerover", onOver, { signal });
    stage.addEventListener("pointerout", onOut, { signal });
    stage.addEventListener("focusin", onFocusIn, { signal });
    stage.addEventListener("focusout", onFocusOut, { signal });
    stage.addEventListener("click", onClick, { signal });
    return () => {
      events.abort();
      for (const timer of drains.values()) clearTimeout(timer);
    };
  }, [live]);

  // Plays one button after the other while nobody is using them.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    // A ripple the last run left open, because the component was paused or this was turned off.
    if (!autoPlay || !stopped) {
      for (const button of stage.querySelectorAll<HTMLElement>(`[${ON}]`)) {
        if (!button.matches(":hover, :focus-visible")) drainTo(button, AUTO_PATHS[0]![1]);
      }
    }
    if (stopped || !autoPlay) return undefined;

    let turn = 0;
    let quietUntil = 0;
    let playing: HTMLElement | null = null;
    const release = () => {
      const path = AUTO_PATHS[Math.floor(turn / 2) % AUTO_PATHS.length]!;
      if (playing?.isConnected && !playing.matches(":hover, :focus-visible")) {
        drainTo(playing, path[1]);
      }
      playing = null;
    };
    const timer = setInterval(() => {
      if (performance.now() < quietUntil || stage.matches(":hover, :has(:focus-visible)")) return;
      if (document.hidden || stage.closest("[data-mxac-offscreen]")) return;
      if (turn % 2 === 0) {
        const buttons = stage.children;
        const index = (turn / 2) % Math.max(1, buttons.length);
        playing = (buttons[index] as HTMLElement | undefined) ?? null;
        if (playing) fillFrom(playing, AUTO_PATHS[(turn / 2) % AUTO_PATHS.length]![0]);
      } else {
        release();
      }
      turn += 1;
    }, 1250);

    const onUse = () => {
      quietUntil = performance.now() + 4000;
      if (playing) {
        release();
        turn += 1;
      }
      // The half-filled pose the first button starts in.
      const first = stage.firstElementChild as HTMLElement | null;
      if (first && !first.hasAttribute(ON) && !first.matches(":hover") && readCircle(first).radius)
        drainTo(first, AUTO_PATHS[0]![0]);
    };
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

  return (
    <EffectRoot
      {...rest}
      defaultHeight={340}
      label={count > 1 ? "Ripple buttons" : "Ripple button"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-ripple-button-background": background,
        "--mxac-ripple-button-ink": textColor,
        "--mxac-ripple-button-duration": `${durationMs}ms`,
        "--mxac-ripple-button-unit": unit,
        "--mxac-ripple-button-cols": cols,
        "--mxac-ripple-button-rows": Math.ceil(count / cols),
        "--mxac-ripple-button-narrow-cols": narrowCols,
        "--mxac-ripple-button-narrow-rows": Math.ceil(count / narrowCols),
      }}
    >
      <div className="mxac-ripple-button" ref={stageRef}>
        {items.map((item, index) => {
          const color = item.color ?? "#2f4bff";
          const icon = item.icon === undefined ? "arrowRight" : item.icon;
          const posed = autoPlay && index === 0;
          const shared = {
            className: "mxac-ripple-button-item",
            "aria-label": item.label,
            "data-mxac-ripple-button-long": needs[index]! > MAX_UNIT ? "" : undefined,
            onClick: () => onSelect?.(item, index),
            style: {
              "--mxac-ripple-button-color": color,
              "--mxac-ripple-button-on-color": item.hoverTextColor ?? readableOn(color),
              // The effect moves the circle from here on; React never touches it again.
              "--mxac-ripple-button-x": posed ? "4%" : "50%",
              "--mxac-ripple-button-y": posed ? "20%" : "50%",
              "--mxac-ripple-button-r": posed ? "72%" : "0%",
            } as CSSProperties,
          };
          const face = (
            <>
              <span className="mxac-ripple-button-text">{item.label}</span>
              {icon ? <Icon name={icon} strokeWidth={2} /> : null}
            </>
          );
          const content = (
            <>
              <span className="mxac-ripple-button-echo" aria-hidden="true" />
              <span className="mxac-ripple-button-label" aria-hidden="true">
                {face}
              </span>
              <span className="mxac-ripple-button-wave" aria-hidden="true" />
              <span className="mxac-ripple-button-label mxac-ripple-button-fill" aria-hidden="true">
                {face}
              </span>
              <span className="mxac-ripple-button-rings" aria-hidden="true">
                {Array.from({ length: RING_COUNT }, (_, ring) => (
                  <span className="mxac-ripple-button-ring" key={ring} />
                ))}
              </span>
            </>
          );
          return item.href ? (
            <a {...shared} key={index} href={item.href}>
              {content}
            </a>
          ) : (
            <button {...shared} key={index} type="button">
              {content}
            </button>
          );
        })}
      </div>
    </EffectRoot>
  );
}
