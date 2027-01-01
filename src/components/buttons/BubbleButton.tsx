"use client";

import { type FocusEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps } from "../core/types";
import { clamp, toInt } from "../core/utils";
import { type BubbleInput, setupBubbles } from "./BubbleButtonScene";

export interface BubbleButtonProps extends CanvasEffectProps {
  /** Text on the button. @default "Make it pop" */
  label?: string;
  /** Colour of the button under the bubbles. @default "#4b2bd6" */
  color?: string;
  /** Colours of the discs and bubbles. @default ["#f93f97", "#8a55ff", "#2b93ff", "#f6546e"] */
  bubbleColors?: string[];
  /** Text colour. @default "#ffffff" */
  textColor?: string;
  /** Backdrop colour. @default "#e9e6ff" */
  background?: string;
  /** Discs inside the button (6–90); small boxes use fewer. @default 38 */
  count?: number;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
  /** Swarm and burst by itself until someone uses the button. @default true */
  autoPlay?: boolean;
}

/** A tap is over before the discs have gathered, so they stay for a moment. */
const TOUCH_LINGER_MS = 1400;
const PRESS_BUBBLES = 26;
const DEFAULT_COLORS = ["#f93f97", "#8a55ff", "#2b93ff", "#f6546e"];

const styles = {
  id: "bubble-button",
  css: `
.mxac-root .mxac-bubble-button-stage {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(46cqmax 46cqmax at 12% 8%, color-mix(in srgb, var(--mxac-bubble-button-tint-a) 26%, transparent), transparent 70%),
    radial-gradient(52cqmax 52cqmax at 92% 96%, color-mix(in srgb, var(--mxac-bubble-button-tint-b) 26%, transparent), transparent 70%),
    var(--mxac-bubble-button-bg);
  font-size: max(14px, min(6.4cqw, 10.5cqh, 50px) * var(--mxac-bubble-button-fit));
}
.mxac-root .mxac-bubble-button-discs {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
.mxac-root .mxac-bubble-button-discs .mxac-effect {
  background: none;
}
/* No transform or z-index here: the plate has to lie under the canvas and the label over it. */
.mxac-root .mxac-bubble-button {
  position: relative;
  display: block;
  max-width: 88cqw;
  margin: 0;
  padding: 0.95em 1.7em;
  appearance: none;
  border: 0;
  border-radius: 2em;
  outline: none;
  background: none;
  box-shadow: none;
  color: var(--mxac-bubble-button-ink);
  cursor: pointer;
  font: 700 1em / 1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: -0.015em;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
.mxac-root .mxac-bubble-button::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background: var(--mxac-bubble-button-color);
  box-shadow: 0 0.6em 1.3em -0.35em color-mix(in srgb, var(--mxac-bubble-button-color) 62%, transparent);
  transition: box-shadow 0.45s ease;
}
/* A glass edge over the discs. */
.mxac-root .mxac-bubble-button::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: inherit;
  background: linear-gradient(rgba(255, 255, 255, 0.2), transparent 42%);
  box-shadow:
    inset 0 0.05em 0.04em rgba(255, 255, 255, 0.55),
    inset 0 0 0 0.03em rgba(255, 255, 255, 0.28),
    inset 0 -0.22em 0.4em -0.1em rgba(20, 0, 90, 0.32);
  pointer-events: none;
}
.mxac-root .mxac-bubble-button-label {
  position: relative;
  z-index: 3;
  display: block;
  text-wrap: balance;
  letter-spacing: inherit;
  text-shadow: 0 0.04em 0.16em rgba(25, 0, 80, 0.42);
  transition: transform 0.5s cubic-bezier(0.3, 1.9, 0.4, 1);
}
.mxac-root .mxac-bubble-button:is(:hover, :focus-visible)::before {
  box-shadow: 0 0.9em 1.7em -0.35em color-mix(in srgb, var(--mxac-bubble-button-color) 78%, transparent);
}
.mxac-root .mxac-bubble-button:active .mxac-bubble-button-label {
  transform: scale(0.93);
  transition-duration: 0.08s;
}
.mxac-root .mxac-bubble-button:focus-visible {
  outline: 0.07em solid var(--mxac-bubble-button-color);
  outline-offset: 0.14em;
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-bubble-button-stage {
    font-size: max(14px, min(8.8cqw, 8cqh, 50px) * var(--mxac-bubble-button-fit));
  }
}
`,
};

/** A glassy button full of soft discs that swarm round the pointer and burst out on a click. */
export function BubbleButton({
  label = "Make it pop",
  color = "#4b2bd6",
  bubbleColors,
  textColor = "#ffffff",
  background = "#e9e6ff",
  count = 38,
  href,
  onPress,
  autoPlay = true,
  speed,
  quality,
  paused,
  respectReducedMotion,
  ...rest
}: BubbleButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const buttonRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const lingerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inputRef = useRef<BubbleInput>({ hovered: false, focused: false, x: null, y: 0, burst: 0 });
  const [used, setUsed] = useState(false);

  // Keyed by content: a new array with the same colours must not repaint the sprites.
  const colorKey = JSON.stringify(bubbleColors?.length ? bubbleColors : DEFAULT_COLORS);
  const colors = useMemo(() => JSON.parse(colorKey) as string[], [colorKey]);

  useEffect(() => () => clearTimeout(lingerRef.current), []);

  // A paused canvas draws no frames of its own, so ask for one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what the picture shows
  useEffect(() => {
    inputRef.current.refresh?.();
  }, [colors, label]);

  /** Pointer and keyboard focus each keep the swarm together on their own. */
  const hold = (by: "hovered" | "focused", on: boolean) => {
    if (by === "hovered") clearTimeout(lingerRef.current);
    inputRef.current[by] = on;
    if (on) setUsed(true);
  };

  const trackPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    inputRef.current.x = event.clientX - rect.left;
    inputRef.current.y = event.clientY - rect.top;
  };

  const shared = {
    ref: buttonRef,
    className: "mxac-bubble-button",
    onPointerEnter: () => hold("hovered", true),
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === "mouse") hold("hovered", false);
      else lingerRef.current = setTimeout(() => hold("hovered", false), TOUCH_LINGER_MS);
    },
    // A mouse click focuses the button too; the swarm should still part when the mouse leaves.
    onFocus: (event: FocusEvent) => hold("focused", event.currentTarget.matches(":focus-visible")),
    onBlur: () => hold("focused", false),
    onClick: () => {
      if (!stopped) inputRef.current.burst = PRESS_BUBBLES;
      setUsed(true);
      onPress?.();
    },
    children: <span className="mxac-bubble-button-label">{label}</span>,
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Button filled with bubbles"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        // Long labels get smaller letters, so the button keeps its shape.
        "--mxac-bubble-button-fit": clamp(18 / Math.max(1, label.length), 0.5, 1).toFixed(3),
        "--mxac-bubble-button-bg": background,
        "--mxac-bubble-button-color": color,
        "--mxac-bubble-button-ink": textColor,
        "--mxac-bubble-button-tint-a": colors[0],
        "--mxac-bubble-button-tint-b": colors[2 % colors.length],
      }}
    >
      <div
        className="mxac-bubble-button-stage mxac-follows-pointer"
        onPointerMove={trackPointer}
        onPointerLeave={() => {
          // A lifted finger leaves the swarm where it tapped.
          if (!inputRef.current.hovered) inputRef.current.x = null;
        }}
      >
        <div className="mxac-bubble-button-discs">
          <CanvasHost
            fill
            decorative
            defaultHeight={360}
            label=""
            setup={setupBubbles}
            speed={speed}
            quality={quality}
            paused={stopped}
            respectReducedMotion={false}
            options={{
              input: inputRef.current,
              button: () => buttonRef.current,
              label,
              colors,
              count: toInt(count, 38, 6, 90),
              demo: autoPlay && !used,
            }}
          />
        </div>
        {href === undefined ? <button type="button" {...shared} /> : <a href={href} {...shared} />}
      </div>
    </EffectRoot>
  );
}
