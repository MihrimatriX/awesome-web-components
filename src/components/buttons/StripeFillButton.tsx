"use client";

import { type FocusEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, CssSize } from "../core/types";
import { clamp, cssSize, readableOn, toInt, toNumber } from "../core/utils";
import { type StripeFillInput, setupStripes } from "./StripeFillButtonScene";

export interface StripeFillButtonProps extends CanvasEffectProps {
  /** Text on the button. @default "Curtain up" */
  label?: string;
  /** Main colour of the lines and of the solid face: any CSS colour. @default "#c9ff4a" */
  color?: string;
  /** Second colour mixed into the lines. @default "#2fe6a6" */
  accent?: string;
  /** How many lines the button is made of (24–160). Small buttons use fewer. @default 84 */
  lines?: number;
  /** Corner radius. @default "0.28em" */
  radius?: CssSize;
  /** Backdrop colour. @default "#071613" */
  background?: string;
  /** Draw the faint curtain of tall lines behind the button. @default true */
  curtain?: boolean;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
  /** Let the lines close and open by themselves until someone uses the button. @default true */
  autoPlay?: boolean;
}

/** A tap is over before the lines have closed, so the button stays on for a moment. */
const TOUCH_LINGER_MS = 1500;

const styles = {
  id: "stripe-fill-button",
  css: `
.mxac-root .mxac-stripe-fill-button-stage {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(
      70% 95% at 50% 50%,
      color-mix(in srgb, var(--mxac-stripe-fill-button-accent) 15%, transparent),
      transparent 78%
    ),
    var(--mxac-stripe-fill-button-bg);
  font-size: max(14px, min(5.6cqw, 11cqh, 42px) * var(--mxac-stripe-fill-button-fit));
}
.mxac-root .mxac-stripe-fill-button-lines {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
}
.mxac-root .mxac-stripe-fill-button-lines .mxac-effect {
  background: none;
}
.mxac-root .mxac-stripe-fill-button {
  position: relative;
  display: block;
  min-width: 11em;
  max-width: 86cqw;
  margin: 0;
  padding: 1.15em 1.9em;
  appearance: none;
  border: 0;
  border-radius: var(--mxac-stripe-fill-button-radius);
  outline: none;
  background: none;
  box-shadow: none;
  color: color-mix(in srgb, var(--mxac-stripe-fill-button-color) 12%, #fff);
  cursor: pointer;
  font: 650 1em / 1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: 0.02em;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
.mxac-root .mxac-stripe-fill-button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 5px;
}
.mxac-root .mxac-stripe-fill-button-label {
  display: block;
  /* Room for the tails of g and y, which overflow would cut. */
  margin: -0.15em 0;
  padding: 0.15em 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: transform 0.35s cubic-bezier(0.2, 1.3, 0.3, 1);
}
/* The same words in ink, laid over the first and uncovered where the face is solid. */
.mxac-root .mxac-stripe-fill-button-ink {
  position: absolute;
  inset: 0;
  display: block;
  padding: inherit;
  color: var(--mxac-stripe-fill-button-ink);
  clip-path: var(--mxac-stripe-fill-button-clip, inset(0 50%));
  pointer-events: none;
}
.mxac-root .mxac-stripe-fill-button:active .mxac-stripe-fill-button-label {
  transform: scale(0.94);
  transition-duration: 0.08s;
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-stripe-fill-button-stage {
    font-size: max(14px, min(7.4cqw, 7cqh, 42px) * var(--mxac-stripe-fill-button-fit));
  }
  .mxac-root .mxac-stripe-fill-button {
    padding-block: 1.7em;
  }
}
`,
};

/** A button made of thin vertical lines that shoot up and down and close into a solid, glowing face. */
export function StripeFillButton({
  label = "Curtain up",
  color = "#c9ff4a",
  accent = "#2fe6a6",
  lines = 84,
  radius = "0.28em",
  background = "#071613",
  curtain = true,
  href,
  onPress,
  autoPlay = true,
  speed,
  quality,
  paused,
  respectReducedMotion,
  ...rest
}: StripeFillButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion) || toNumber(speed, 1) <= 0;
  const buttonRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const lingerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inputRef = useRef<StripeFillInput>({ hovered: false, focused: false, x: 0.5, kick: false });
  const [used, setUsed] = useState(false);
  const demo = autoPlay && !used;
  const count = toInt(lines, 84, 24, 160);

  useEffect(() => () => clearTimeout(lingerRef.current), []);

  // A canvas that stands still draws no frames of its own, so ask for one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what the picture shows
  useEffect(() => {
    if (stopped) inputRef.current.refresh?.(false);
  }, [stopped, color, accent, background, curtain]);

  /** Pointer and keyboard focus each keep the button lit on their own. */
  const hold = (by: "hovered" | "focused", on: boolean) => {
    if (by === "hovered") clearTimeout(lingerRef.current);
    inputRef.current[by] = on;
    if (on) setUsed(true);
    if (stopped) inputRef.current.refresh?.(true);
  };

  const shared = {
    ref: buttonRef,
    className: "mxac-stripe-fill-button",
    onPointerEnter: (event: PointerEvent) => {
      const rect = event.currentTarget.getBoundingClientRect();
      inputRef.current.x = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      hold("hovered", true);
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === "mouse") hold("hovered", false);
      else lingerRef.current = setTimeout(() => hold("hovered", false), TOUCH_LINGER_MS);
    },
    // A mouse click focuses the button too; the lines should still open when it leaves.
    onFocus: (event: FocusEvent) => {
      if (!event.currentTarget.matches(":focus-visible")) return;
      inputRef.current.x = 0.5;
      hold("focused", true);
    },
    onBlur: () => hold("focused", false),
    onClick: () => {
      if (!stopped) inputRef.current.kick = true;
      onPress?.();
    },
    children: (
      <>
        <span className="mxac-stripe-fill-button-label">{label}</span>
        <span className="mxac-stripe-fill-button-ink" aria-hidden="true">
          <span className="mxac-stripe-fill-button-label">{label}</span>
        </span>
      </>
    ),
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Button made of moving vertical lines"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        // Long labels get smaller letters before they are cut off.
        "--mxac-stripe-fill-button-fit": clamp(22 / Math.max(1, label.length), 0.5, 1).toFixed(3),
        "--mxac-stripe-fill-button-bg": background,
        "--mxac-stripe-fill-button-color": color,
        "--mxac-stripe-fill-button-accent": accent,
        "--mxac-stripe-fill-button-ink": readableOn(color),
        "--mxac-stripe-fill-button-radius": cssSize(radius),
      }}
    >
      <div className="mxac-stripe-fill-button-stage">
        <div className="mxac-stripe-fill-button-lines">
          <CanvasHost
            fill
            decorative
            defaultHeight={360}
            label=""
            setup={setupStripes}
            resetKey={`${label}|${count}|${radius}`}
            speed={speed}
            quality={quality}
            paused={stopped}
            respectReducedMotion={false}
            options={{
              input: inputRef.current,
              button: () => buttonRef.current,
              color,
              accent,
              background,
              lines: count,
              backdrop: curtain,
              demo,
              stopped,
            }}
          />
        </div>
        {href === undefined ? <button type="button" {...shared} /> : <a href={href} {...shared} />}
      </div>
    </EffectRoot>
  );
}
