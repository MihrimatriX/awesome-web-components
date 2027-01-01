"use client";

import { type FocusEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps } from "../core/types";
import { toNumber } from "../core/utils";
import { type SmokeInput, setupSmoke } from "./SmokeButtonScene";

export interface SmokeButtonProps extends CanvasEffectProps {
  /** Text on the button. @default "Ignite" */
  label?: string;
  /** Colour of the smoke. @default "#d5dbe6" */
  smokeColor?: string;
  /** Light behind the button that the nearest smoke picks up. @default "#8aa4ff" */
  glowColor?: string;
  /** Amount of smoke (0.3–2). @default 1 */
  density?: number;
  /** Backdrop colour. @default "#121317" */
  background?: string;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
  /** Let a little smoke drift out until someone uses the button. @default true */
  autoPlay?: boolean;
}

/** A tap is over before the smoke is out, so it keeps burning for a moment. */
const TOUCH_LINGER_MS = 1100;
const PRESS_PUFFS = 14;

const styles = {
  id: "smoke-button",
  css: `
.mxac-root .mxac-smoke-button-stage {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(70% 90% at 50% 62%, rgba(255, 255, 255, 0.06), transparent 75%),
    var(--mxac-smoke-button-bg);
  font-size: clamp(13px, min(4.6cqw, 8.2cqh), 27px);
}
.mxac-root .mxac-smoke-button-air {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  /* Smoke thins out towards the top instead of being cut off by the edge. */
  -webkit-mask-image: linear-gradient(rgba(0, 0, 0, 0.06), #000 30%);
  mask-image: linear-gradient(rgba(0, 0, 0, 0.06), #000 30%);
}
.mxac-root .mxac-smoke-button-air .mxac-effect {
  background: none;
}
/* Held still, the smoke answers by lighting up instead of moving. */
.mxac-root[data-mxac-stopped="true"] .mxac-smoke-button-stage:has(.mxac-smoke-button:is(:hover, :focus-visible)) .mxac-smoke-button-air {
  filter: brightness(1.2);
}

.mxac-root .mxac-smoke-button {
  position: relative;
  /* Low enough to leave the smoke room to rise. */
  top: 7cqh;
  display: block;
  max-width: 82cqw;
  margin: 0;
  padding: 1.05em 2.5em;
  appearance: none;
  border: 0;
  border-radius: 0.5em;
  outline: none;
  background: linear-gradient(#2a2c33, #16171b 70%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.17),
    inset 0 0 0 1px rgba(255, 255, 255, 0.055),
    0 1em 1.8em -0.6em rgba(0, 0, 0, 0.85);
  color: #e9ecf2;
  cursor: pointer;
  font: 600 1em / 1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
  transition: transform 0.4s cubic-bezier(0.2, 1.2, 0.3, 1);
}
.mxac-root .mxac-smoke-button::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(
    80% 130% at 50% -30%,
    color-mix(in srgb, var(--mxac-smoke-button-glow) 50%, transparent),
    transparent 75%
  );
  box-shadow: inset 0 1px 0 var(--mxac-smoke-button-glow);
  opacity: 0;
  transition: opacity 0.5s ease;
}
.mxac-root .mxac-smoke-button-label {
  position: relative;
  letter-spacing: 0.07em;
}
.mxac-root .mxac-smoke-button:is(:hover, :focus-visible)::before {
  opacity: 0.75;
}
.mxac-root .mxac-smoke-button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 4px;
}
.mxac-root .mxac-smoke-button:active {
  transform: scale(0.965);
  transition-duration: 0.08s;
}
@container (max-width: 480px) {
  .mxac-root .mxac-smoke-button-stage {
    font-size: clamp(13px, min(5.6cqw, 8.2cqh), 27px);
  }
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-smoke-button-stage {
    font-size: clamp(13px, min(6.8cqw, 6cqh), 27px);
  }
}
`,
};

/** A dark button that lets soft smoke billow out from behind it while it is hovered. */
export function SmokeButton({
  label = "Ignite",
  smokeColor = "#d5dbe6",
  glowColor = "#8aa4ff",
  density = 1,
  background = "#121317",
  href,
  onPress,
  autoPlay = true,
  speed,
  quality,
  paused,
  respectReducedMotion,
  ...rest
}: SmokeButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const buttonRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const lingerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inputRef = useRef<SmokeInput>({ hovered: false, focused: false, x: null, y: 0, burst: 0 });
  const [used, setUsed] = useState(false);
  // Whether there is smoke to move. Once the air is clear the canvas loop goes to sleep.
  const [burning, setBurning] = useState(false);
  const demo = autoPlay && !used;
  const amount = toNumber(density, 1, 0.3, 2);

  useEffect(() => () => clearTimeout(lingerRef.current), []);

  // A held or sleeping canvas draws no frames of its own, so ask for one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what the picture shows
  useEffect(() => {
    inputRef.current.refresh?.();
  }, [smokeColor, glowColor, amount, label]);

  /** Pointer and keyboard focus each keep the smoke going on their own. */
  const hold = (by: "hovered" | "focused", on: boolean) => {
    if (by === "hovered") clearTimeout(lingerRef.current);
    inputRef.current[by] = on;
    if (!on) return;
    setUsed(true);
    setBurning(true);
  };

  const trackPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    inputRef.current.x = event.clientX - rect.left;
    inputRef.current.y = event.clientY - rect.top;
  };
  const forgetPointer = () => {
    inputRef.current.x = null;
  };

  const shared = {
    ref: buttonRef,
    className: "mxac-smoke-button",
    onPointerEnter: () => hold("hovered", true),
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === "mouse") hold("hovered", false);
      else lingerRef.current = setTimeout(() => hold("hovered", false), TOUCH_LINGER_MS);
    },
    // A mouse click focuses the button too; the smoke should still clear when it leaves.
    onFocus: (event: FocusEvent) => hold("focused", event.currentTarget.matches(":focus-visible")),
    onBlur: () => hold("focused", false),
    onClick: () => {
      if (!stopped) inputRef.current.burst = PRESS_PUFFS;
      setUsed(true);
      setBurning(true);
      onPress?.();
    },
    children: <span className="mxac-smoke-button-label">{label}</span>,
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Button with rising smoke"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-smoke-button-bg": background,
        "--mxac-smoke-button-glow": glowColor,
      }}
    >
      <div
        className="mxac-smoke-button-stage mxac-follows-pointer"
        onPointerMove={trackPointer}
        onPointerLeave={forgetPointer}
      >
        <div className="mxac-smoke-button-air">
          <CanvasHost
            fill
            decorative
            defaultHeight={360}
            label=""
            setup={setupSmoke}
            speed={speed}
            quality={quality}
            paused={stopped || !(demo || burning)}
            respectReducedMotion={false}
            options={{
              input: inputRef.current,
              button: () => buttonRef.current,
              label,
              smokeColor,
              glowColor,
              density: amount,
              demo,
              stopped,
              onClear: () => setBurning(false),
            }}
          />
        </div>
        {href === undefined ? <button type="button" {...shared} /> : <a href={href} {...shared} />}
      </div>
    </EffectRoot>
  );
}
