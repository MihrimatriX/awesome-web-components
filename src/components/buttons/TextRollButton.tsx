"use client";

import { type CSSProperties, type PointerEvent, type ReactNode, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, cx, readableOn, toInt } from "../core/utils";

export interface TextRollButtonItem {
  /** Text of the button. Every letter of it rolls on its own. */
  label: string;
  /** Colour that fills the face on hover. */
  color?: string;
  /** Text on the filled face. Dark or white by default, whichever reads better on a hex `color`. */
  hoverTextColor?: string;
  /** Icon after the label; it rolls as the last letter. */
  icon?: IconName;
  /** Renders a link instead of a button. */
  href?: string;
}

export interface TextRollButtonProps extends Omit<BaseProps, "onSelect"> {
  /** The buttons. Pass one item for a single button. */
  items?: readonly TextRollButtonItem[];
  /** `"drum"` turns each letter in depth, `"slide"` moves it flat behind a slot. @default "drum" */
  roll?: "drum" | "slide";
  /** Where the roll starts: at the letter under the pointer, or always at the same place. @default "pointer" */
  origin?: "pointer" | "start" | "center" | "end";
  /** Time one letter takes to roll, in milliseconds. @default 620 */
  duration?: number;
  /** Wait between one letter and the next, in milliseconds. @default 34 */
  stagger?: number;
  /** Outline and text of a resting button. @default "#fff6e6" */
  color?: string;
  /** Stage behind the buttons; any CSS background, `"transparent"` too. */
  background?: string;
  /** Roll the buttons one after the other until someone uses them. @default true */
  autoPlay?: boolean;
  /** Called when a button is pressed. */
  onSelect?: (item: TextRollButtonItem, index: number) => void;
}

const DEFAULT_ITEMS: readonly TextRollButtonItem[] = [
  { label: "Discover", color: "#d8ff3e", icon: "arrowRight" },
  { label: "Say hello", color: "#ffb0dc", icon: "chat" },
  { label: "Take off", color: "#ffd23f", icon: "rocket" },
];

const DEFAULT_BACKGROUND =
  "radial-gradient(90% 120% at 22% 8%, #4257ff 0%, #2333e6 48%, #1a22c4 100%)";

const ON = "data-mxac-text-roll-button-on";

const styles = {
  id: "text-roll-button",
  css: `
.mxac-root .mxac-text-roll-button {
  display: grid;
  grid-template-columns: repeat(var(--mxac-text-roll-button-cols), auto);
  width: 100%;
  height: 100%;
  justify-content: safe center;
  align-content: safe center;
  gap: 0.36em 0.9em;
  overflow: auto;
  scrollbar-width: none;
  background: var(--mxac-text-roll-button-background);
  color: var(--mxac-text-roll-button-ink);
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(12px, min(90cqw / (var(--mxac-text-roll-button-unit) * var(--mxac-text-roll-button-cols) + 0.9), 88cqh / (2.36 * var(--mxac-text-roll-button-rows))), 84px);
}
.mxac-root .mxac-text-roll-button-item {
  --mxac-text-roll-button-from: 0;
  position: relative;
  /* Spare width becomes a diagonal: first button to the left, last one to the right. */
  left: calc(var(--mxac-text-roll-button-place) * max(0px, 88cqw - var(--mxac-text-roll-button-unit) * var(--mxac-text-roll-button-cols) * 1em) * 0.94);
  display: flex;
  align-items: center;
  justify-content: center;
  justify-self: center;
  box-sizing: border-box;
  height: 2em;
  margin: 0;
  padding: 0 0.92em;
  border: 0;
  border-radius: 99em;
  appearance: none;
  background: none;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-weight: 900;
  line-height: 1.2;
  letter-spacing: 0;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  white-space: nowrap;
  outline: 0 solid transparent;
  outline-offset: 0.12em;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
  transition: transform 420ms cubic-bezier(0.2, 1.7, 0.4, 1);
}
.mxac-root .mxac-text-roll-button-item:active {
  transform: scale(0.965);
  transition-duration: 90ms;
}
.mxac-root .mxac-text-roll-button-item:focus-visible {
  outline: max(2px, 0.06em) solid var(--mxac-text-roll-button-ink);
}
.mxac-root .mxac-text-roll-button-face {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
}
.mxac-root .mxac-text-roll-button-face::after {
  content: "";
  position: absolute;
  inset: 0;
  border: max(1.5px, 0.06em) solid currentColor;
  border-radius: inherit;
}
/* A sheet with a domed top that is pushed up through the button. */
.mxac-root .mxac-text-roll-button-fill {
  position: absolute;
  top: 0;
  left: -14%;
  display: block;
  width: 128%;
  height: 190%;
  border-radius: 50% 50% 0 0 / 34% 34% 0 0;
  background: var(--mxac-text-roll-button-fill);
  transform: translateY(54%);
  transition: transform calc(var(--mxac-text-roll-button-duration) * 1.05) cubic-bezier(0.5, 0, 0.2, 1);
}
.mxac-root .mxac-text-roll-button-text {
  position: relative;
  display: flex;
  align-items: center;
  pointer-events: none;
}
.mxac-root .mxac-text-roll-button-cell {
  position: relative;
  display: block;
  height: 1.3em;
  margin-right: 0.035em;
  line-height: 1.3em;
  white-space: pre;
  perspective: 4.2em;
}
.mxac-root .mxac-text-roll-button-cell:last-child {
  margin-right: 0;
}
.mxac-root .mxac-text-roll-button-icon {
  margin-left: 0.34em;
}
.mxac-root .mxac-text-roll-button-icon svg {
  display: block;
  width: 1em;
  height: 1.3em;
}
.mxac-root .mxac-text-roll-button-drum {
  /* Counted from the letter the pointer is at, in both directions. */
  --mxac-text-roll-button-steps: max(var(--mxac-text-roll-button-i) - var(--mxac-text-roll-button-from), var(--mxac-text-roll-button-from) - var(--mxac-text-roll-button-i));
  position: relative;
  display: block;
  height: 100%;
  transform: translateZ(-0.65em);
  transform-style: preserve-3d;
  transition: transform var(--mxac-text-roll-button-duration) cubic-bezier(0.35, 0, 0.12, 1.12);
  transition-delay: calc(var(--mxac-text-roll-button-steps) * var(--mxac-text-roll-button-stagger));
}
.mxac-root .mxac-text-roll-button-side {
  display: block;
  height: 100%;
  backface-visibility: hidden;
  transform: translateZ(0.65em);
}
.mxac-root .mxac-text-roll-button-side + .mxac-text-roll-button-side {
  position: absolute;
  inset: 0;
  color: var(--mxac-text-roll-button-on-fill);
  transform: rotateX(-90deg) translateZ(0.65em);
}
.mxac-root .mxac-text-roll-button[data-roll="slide"] .mxac-text-roll-button-cell {
  overflow: hidden;
  overflow: clip;
  /* Taller slot: nothing of a g or a y may be cut off. */
  height: 1.5em;
  line-height: 1.5em;
  perspective: none;
}
.mxac-root .mxac-text-roll-button[data-roll="slide"] .mxac-text-roll-button-icon svg {
  height: 1.5em;
}
.mxac-root .mxac-text-roll-button[data-roll="slide"] .mxac-text-roll-button-drum {
  transform: none;
  transform-style: flat;
}
.mxac-root .mxac-text-roll-button[data-roll="slide"] .mxac-text-roll-button-side {
  transform: none;
}
.mxac-root .mxac-text-roll-button[data-roll="slide"] .mxac-text-roll-button-side + .mxac-text-roll-button-side {
  transform: translateY(100%);
}
.mxac-root .mxac-text-roll-button-item:is(:hover, :focus-visible, [${ON}]) .mxac-text-roll-button-fill {
  transform: translateY(-27%);
}
.mxac-root .mxac-text-roll-button-item:is(:hover, :focus-visible, [${ON}]) .mxac-text-roll-button-face::after {
  border-color: var(--mxac-text-roll-button-fill);
}
.mxac-root .mxac-text-roll-button-item:is(:hover, :focus-visible, [${ON}]) .mxac-text-roll-button-drum {
  transform: translateZ(-0.65em) rotateX(90deg);
}
.mxac-root .mxac-text-roll-button[data-roll="slide"] .mxac-text-roll-button-item:is(:hover, :focus-visible, [${ON}]) .mxac-text-roll-button-drum {
  transform: translateY(-100%);
}
/* The label itself: one plain text for screen readers, the letters are decoration. */
.mxac-root .mxac-text-roll-button-name {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.mxac-root .mxac-text-roll-button[data-columns="2"] {
  grid-template-columns: repeat(2, calc(var(--mxac-text-roll-button-unit) * 1em));
}
.mxac-root .mxac-text-roll-button[data-columns="2"] .mxac-text-roll-button-item {
  justify-self: stretch;
}
@container (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-text-roll-button.mxac-text-roll-button {
    grid-template-columns: auto;
    gap: 0.62em;
    font-size: clamp(12px, min(92cqw / var(--mxac-text-roll-button-unit), 88cqh / (3.1 * var(--mxac-text-roll-button-count))), 84px);
  }
  .mxac-root .mxac-text-roll-button-item {
    left: 0;
    justify-self: stretch;
    height: 2.5em;
  }
}
`,
};

/** Whole characters, so an emoji or a letter with a combining accent stays in one piece. */
function splitLetters(text: string): string[] {
  if (typeof Intl === "undefined" || !("Segmenter" in Intl)) return Array.from(text);
  return Array.from(new Intl.Segmenter("en").segment(text), (part) => part.segment);
}

/** Outline buttons whose letters roll over one by one to a second copy while the face fills. */
export function TextRollButton({
  items = DEFAULT_ITEMS,
  roll = "drum",
  origin = "pointer",
  duration = 620,
  stagger = 34,
  color = "#fff6e6",
  background = DEFAULT_BACKGROUND,
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: TextRollButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const [used, setUsed] = useState(false);
  const [turn, setTurn] = useState(0);

  const count = Math.max(1, items.length);
  const cols = count > 4 ? 2 : 1;
  const rows = Math.ceil(count / cols);
  const words = items.map((item) => splitLetters(item.label));
  // Widest button in em, so the type is as large as the longest label allows.
  const unit = Math.max(
    5,
    ...words.map((letters, index) => letters.length * 0.57 + (items[index]?.icon ? 3.35 : 2)),
  );
  // With one button every second turn is a rest, otherwise the next one takes over.
  const demo = !autoPlay || used ? -1 : count > 1 ? turn % count : turn % 2;

  useDemoTimer(stageRef, () => setTurn((now) => now + 1), {
    playing: autoPlay && !used && !stopped,
    everyMs: 2000,
    firstMs: 900,
  });

  const fixedOrigin = (length: number) => {
    if (origin === "center") return (length - 1) / 2;
    return origin === "end" ? length - 1 : 0;
  };

  /** The roll starts at the letter nearest to where the pointer comes in, and ends where it leaves. */
  const aim = (event: PointerEvent<HTMLElement>) => {
    setUsed(true);
    if (origin !== "pointer") return;
    const button = event.currentTarget;
    const cells = button.querySelectorAll<HTMLElement>(".mxac-text-roll-button-cell");
    const box = button.querySelector(".mxac-text-roll-button-text")?.getBoundingClientRect();
    if (!box) return;
    const share = clamp((event.clientX - box.left) / Math.max(1, box.width), 0, 1);
    button.style.setProperty(
      "--mxac-text-roll-button-from",
      String(Math.round(share * (cells.length - 1))),
    );
  };

  /** A press sends a hop through the letters, starting where it landed. */
  const hop = (button: HTMLElement) => {
    if (stopped) return;
    const from = Number(button.style.getPropertyValue("--mxac-text-roll-button-from")) || 0;
    const cells = button.querySelectorAll<HTMLElement>(".mxac-text-roll-button-cell");
    cells.forEach((cell, index) => {
      cell.animate?.(
        [
          { transform: "none" },
          { transform: "translateY(-0.2em)", easing: "cubic-bezier(0.4, 0, 0.7, 0.4)" },
          { transform: "none" },
        ],
        {
          duration: 360,
          delay: Math.abs(index - from) * 22,
          easing: "cubic-bezier(0.2, 0.7, 0.3, 1)",
        },
      );
    });
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label={count > 1 ? "Buttons with rolling letters" : "Button with rolling letters"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-text-roll-button-ink": color,
        "--mxac-text-roll-button-background": background,
        "--mxac-text-roll-button-duration": `${toInt(duration, 620, 80, 4000)}ms`,
        "--mxac-text-roll-button-stagger": `${toInt(stagger, 34, 0, 400)}ms`,
        "--mxac-text-roll-button-unit": unit,
        "--mxac-text-roll-button-cols": cols,
        "--mxac-text-roll-button-rows": rows,
        "--mxac-text-roll-button-count": count,
      }}
    >
      <div className="mxac-text-roll-button" data-roll={roll} data-columns={cols} ref={stageRef}>
        {items.map((item, index) => {
          const fill = item.color ?? "#d8ff3e";
          const letters = words[index] ?? [];
          const length = letters.length + (item.icon ? 1 : 0);
          const shared = {
            className: "mxac-text-roll-button-item",
            [ON]: demo === index ? "" : undefined,
            lang: items === DEFAULT_ITEMS ? "en" : undefined,
            onPointerEnter: aim,
            onPointerLeave: aim,
            onPointerDown: aim,
            onFocus: () => setUsed(true),
            onClick: (event: { currentTarget: HTMLElement }) => {
              hop(event.currentTarget);
              onSelect?.(item, index);
            },
            style: {
              "--mxac-text-roll-button-fill": fill,
              "--mxac-text-roll-button-on-fill": item.hoverTextColor ?? readableOn(fill),
              "--mxac-text-roll-button-from": fixedOrigin(length),
              "--mxac-text-roll-button-place":
                cols === 1 && count > 1 ? index / (count - 1) - 0.5 : 0,
            } as CSSProperties,
          };
          const cell = (content: ReactNode, at: number, isIcon = false) => (
            <span
              className={cx("mxac-text-roll-button-cell", isIcon && "mxac-text-roll-button-icon")}
              key={at}
              style={{ "--mxac-text-roll-button-i": at } as CSSProperties}
            >
              <span className="mxac-text-roll-button-drum">
                <span className="mxac-text-roll-button-side">{content}</span>
                <span className="mxac-text-roll-button-side">{content}</span>
              </span>
            </span>
          );
          const inside = (
            <>
              <span className="mxac-text-roll-button-name">{item.label}</span>
              <span className="mxac-text-roll-button-face" aria-hidden="true">
                <span className="mxac-text-roll-button-fill" />
              </span>
              <span className="mxac-text-roll-button-text" aria-hidden="true">
                {letters.map((letter, at) => cell(letter, at))}
                {item.icon
                  ? cell(<Icon name={item.icon} strokeWidth={2.2} />, letters.length, true)
                  : null}
              </span>
            </>
          );
          return item.href ? (
            <a {...shared} key={index} href={item.href}>
              {inside}
            </a>
          ) : (
            <button {...shared} key={index} type="button">
              {inside}
            </button>
          );
        })}
      </div>
    </EffectRoot>
  );
}
