"use client";

import { type FocusEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps } from "../core/types";
import { clamp, toInt } from "../core/utils";
import { type AuraInput, setupAura } from "./AuraButtonScene";

export interface AuraButtonProps extends CanvasEffectProps {
  /** Text on the button. @default "Awaken" */
  label?: string;
  /** Colours of the light, strongest flare first. @default ["#ffb347", "#ff5a36", "#ff3d8b"] */
  colors?: string[];
  /** Colour of the button itself. @default "#6a1136" */
  buttonColor?: string;
  /** Text colour. @default "#fff4e2" */
  textColor?: string;
  /** Backdrop colour. @default "#0e0613" */
  background?: string;
  /** How many sparks the flares shed (0–200). @default 80 */
  sparks?: number;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
  /** Keep a calmer aura alive while nobody uses the button. @default true */
  autoPlay?: boolean;
}

/** A tap is over before the aura has flared up, so it burns on for a moment. */
const TOUCH_LINGER_MS = 1600;
const DEFAULT_COLORS = ["#ffb347", "#ff5a36", "#ff3d8b"];

const styles = {
  id: "aura-button",
  css: `
.mxac-root .mxac-aura-button-stage {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  isolation: isolate;
  background: var(--mxac-aura-button-bg);
  font-size: max(14px, min(6.1cqw, 10.4cqh, 50px) * var(--mxac-aura-button-fit));
}
.mxac-root .mxac-aura-button-haze {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      64% 78% at 50% 52%,
      color-mix(in srgb, var(--mxac-aura-button-haze) 46%, transparent),
      color-mix(in srgb, var(--mxac-aura-button-haze) 25%, transparent) 28%,
      color-mix(in srgb, var(--mxac-aura-button-haze) 9%, transparent) 56%,
      transparent
    );
  opacity: 0.3;
  transition: opacity 0.9s ease;
}
.mxac-root .mxac-aura-button-stage[data-mxac-aura-button-lit="idle"] .mxac-aura-button-haze {
  opacity: 0.62;
}
.mxac-root .mxac-aura-button-stage:has(.mxac-aura-button:is(:hover, :focus-visible)) .mxac-aura-button-haze {
  opacity: 1;
  transition-duration: 0.35s;
}
.mxac-root .mxac-aura-button-light {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}
.mxac-root .mxac-aura-button-light .mxac-effect {
  background: none;
}
.mxac-root .mxac-aura-button {
  position: relative;
  z-index: 1;
  display: block;
  max-width: 68cqw;
  margin: 0;
  padding: 0.98em 2.1em;
  appearance: none;
  border: 0;
  border-radius: 3em;
  outline: none;
  background:
    linear-gradient(rgba(255, 255, 255, 0.17), rgba(255, 255, 255, 0.02) 48%, rgba(0, 0, 0, 0.28)),
    var(--mxac-aura-button-color);
  box-shadow:
    inset 0 0.04em 0.02em rgba(255, 255, 255, 0.34),
    inset 0 0 0 0.035em color-mix(in srgb, var(--mxac-aura-button-a) 60%, transparent),
    0 0.5em 1.2em -0.3em rgba(0, 0, 0, 0.7);
  color: var(--mxac-aura-button-ink);
  cursor: pointer;
  font: 600 1em / 1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: 0.02em;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  transition: background-color 0.5s ease;
}
.mxac-root .mxac-aura-button:is(:hover, :focus-visible) {
  background-color: color-mix(in oklab, var(--mxac-aura-button-color) 55%, var(--mxac-aura-button-b));
}
.mxac-root .mxac-aura-button-label {
  display: block;
  text-wrap: balance;
  letter-spacing: inherit;
  transition: transform 0.5s cubic-bezier(0.3, 1.9, 0.4, 1);
}
.mxac-root .mxac-aura-button:active .mxac-aura-button-label {
  transform: scale(0.94);
  transition-duration: 0.08s;
}
.mxac-root .mxac-aura-button:focus-visible {
  outline: 0.05em solid var(--mxac-aura-button-ink);
  outline-offset: 0.12em;
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-aura-button-stage {
    font-size: max(14px, min(7.4cqw, 8cqh, 46px) * var(--mxac-aura-button-fit));
  }
}
`,
};

/** A pill button with a halo of flares and sparks that circle behind and in front of it. */
export function AuraButton({
  label = "Awaken",
  colors: colorList,
  buttonColor = "#6a1136",
  textColor = "#fff4e2",
  background = "#0e0613",
  sparks = 80,
  href,
  onPress,
  autoPlay = true,
  speed,
  quality,
  paused,
  respectReducedMotion,
  ...rest
}: AuraButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const buttonRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const lingerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inputRef = useRef<AuraInput>({ hovered: false, focused: false, burst: false });
  // Whether there is light to move. Once it has faded the canvas loop goes to sleep.
  // Starts true, so that switching `autoPlay` off lets the aura fade instead of freezing it.
  const [burning, setBurning] = useState(true);

  // Keyed by content: a new array with the same colours must not repaint the sprites.
  const colorKey = JSON.stringify(colorList?.length ? colorList : DEFAULT_COLORS);
  const colors = useMemo(() => JSON.parse(colorKey) as string[], [colorKey]);

  useEffect(() => () => clearTimeout(lingerRef.current), []);

  // A held or sleeping canvas draws no frames of its own, so ask for one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what the picture shows
  useEffect(() => {
    inputRef.current.refresh?.();
  }, [colors, label]);

  /** Pointer and keyboard focus each keep the aura burning on their own. */
  const hold = (by: "hovered" | "focused", on: boolean) => {
    if (by === "hovered") clearTimeout(lingerRef.current);
    inputRef.current[by] = on;
    if (on) setBurning(true);
  };

  const shared = {
    ref: buttonRef,
    className: "mxac-aura-button",
    onPointerEnter: () => hold("hovered", true),
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === "mouse") hold("hovered", false);
      else lingerRef.current = setTimeout(() => hold("hovered", false), TOUCH_LINGER_MS);
    },
    // A mouse click focuses the button too; the aura should still calm down when it leaves.
    onFocus: (event: FocusEvent) => hold("focused", event.currentTarget.matches(":focus-visible")),
    onBlur: () => hold("focused", false),
    onClick: () => {
      if (!stopped) inputRef.current.burst = true;
      setBurning(true);
      onPress?.();
    },
    children: <span className="mxac-aura-button-label">{label}</span>,
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Button with a glowing aura"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        // Long labels get smaller letters, so the button keeps its shape.
        "--mxac-aura-button-fit": clamp(14 / Math.max(1, label.length), 0.5, 1).toFixed(3),
        "--mxac-aura-button-bg": background,
        "--mxac-aura-button-color": buttonColor,
        "--mxac-aura-button-ink": textColor,
        "--mxac-aura-button-a": colors[0],
        "--mxac-aura-button-b": colors[1 % colors.length],
        "--mxac-aura-button-haze": colors[2 % colors.length],
      }}
    >
      <div
        className="mxac-aura-button-stage"
        data-mxac-aura-button-lit={autoPlay ? "idle" : undefined}
      >
        <div className="mxac-aura-button-haze" />
        {href === undefined ? <button type="button" {...shared} /> : <a href={href} {...shared} />}
        <div className="mxac-aura-button-light">
          <CanvasHost
            fill
            decorative
            defaultHeight={360}
            label=""
            setup={setupAura}
            speed={speed}
            quality={quality}
            paused={stopped || !(autoPlay || burning)}
            respectReducedMotion={false}
            options={{
              input: inputRef.current,
              button: () => buttonRef.current,
              label,
              colors,
              sparks: toInt(sparks, 80, 0, 200),
              idle: autoPlay,
              onFaded: () => setBurning(false),
            }}
          />
        </div>
      </div>
    </EffectRoot>
  );
}
